import { randomBytes, randomUUID } from "node:crypto";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  BankLoanProductModel,
  LendingPartnerModel,
  LoanApplicationEventModel,
  LoanApplicationModel,
  LoanPartnerReferralModel,
  type LoanApplicationDoc,
  type LoanConsentRecord,
  type LoanPartnerReferralDoc,
} from "@/models/HomeLoan";
import {
  adminUpdateLoanApplicationSchema,
  createLoanApplicationSchema,
  partnerCallbackPayloadSchema,
  referLoanApplicationSchema,
  withdrawConsentSchema,
} from "@/validations/home-loans";
import { recordHomeLoanAudit } from "@/modules/home-loans/audit";
import {
  evaluateLoanProductRateStatus,
  generateQualifiedDocumentChecklist,
} from "@/modules/home-loans/eligibility-and-comparison";
import {
  HomeLoanConflictError,
  HomeLoanConsentError,
  HomeLoanDomainError,
  HomeLoanNotFoundError,
  HomeLoanValidationError,
} from "@/modules/home-loans/errors";
import { resolveLenderPartnerAdapter } from "@/modules/home-loans/partner-adapter";
import {
  assertHomeLoansAdminAccess,
  assertHomeLoansModuleEnabled,
} from "@/modules/home-loans/rollout-gate";
import {
  assertValidApplicationTransition,
  resolvePartnerCallbackStatusTransition,
} from "@/modules/home-loans/state-machine";

/**
 * property25 — BE-10 Consent-Based Loan Application, Tracking,
 * Partner Referral, Signed Callback & Factual Operational Reporting Service
 * (Phases 19–35, 38, 42).
 */

function generateNonSequentialApplicationRef(): string {
  // Cryptographic random ref prevents sequential ID enumeration!
  return `LSF-HL-${randomBytes(5).toString("hex").toUpperCase()}`;
}

export function assertLoanApplicationReadAccess(
  actor: AuthorizationActor,
  application: Pick<LoanApplicationDoc, "applicantUserId" | "assignedStaffUserId">
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Authentication is required to access loan application records.",
      401,
      "UNAUTHENTICATED"
    );
  }

  const isAuthorizedAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    (hasPermission(actor, "admin:access_dashboard") &&
      hasPermission(actor, "admin:manage_system_settings"));
  if (isAuthorizedAdmin) return;

  if (application.applicantUserId && application.applicantUserId === actor.userId) {
    return;
  }

  throw new AuthorizationError(
    "You do not have permission to view another applicant's home loan record.",
    403,
    "FORBIDDEN"
  );
}

/**
 * Phase 19, 21, 26, 28 — Submit Consent-Based Loan Assistance Application:
 * - Strictly requires authenticated applicant (guest applications locked until approved).
 * - Requires explicit `loanProcessingConsent === true`.
 * - Records granular, unbundled consent entries (processing vs partner sharing vs updates).
 * - Prevents duplicate submissions via unique `idempotencyKey`.
 * - Enriches optional public property context (never private/unpublished drafts!).
 */
export async function submitLoanApplication(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<{
  application: LoanApplicationDoc;
  reusedIdempotent: boolean;
}> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Please sign in to submit a home loan assistance request.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertHomeLoansModuleEnabled("Home Loan Application");
  await connectToMongoDB();

  const input = createLoanApplicationSchema.parse(rawInput);

  // Explicit unbundled processing consent is mandatory (DPDP Act & RBI 2025)
  if (!input.consents.loanProcessingConsent) {
    throw new HomeLoanConsentError(
      "Explicit consent for home loan assistance processing is required before submission."
    );
  }

  // Idempotency check (double-submit / browser retry safety)
  const existing = await LoanApplicationModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existing) {
    if (existing.applicantUserId !== actor.userId) {
      throw new AuthorizationError(
        "Idempotency key belongs to another account.",
        403,
        "FORBIDDEN"
      );
    }
    return {
      application: existing as LoanApplicationDoc,
      reusedIdempotent: true,
    };
  }

  // Optional public property context enrichment (NEVER exposes unpublished drafts!)
  let propertySnapshot: LoanApplicationDoc["propertySnapshot"] = null;
  if (input.propertyId) {
    const prop = await prisma.property.findUnique({
      where: { id: input.propertyId },
      select: {
        id: true,
        title: true,
        status: true,
        deletedAt: true,
        price: true,
        category: true,
        location: { select: { city: true } },
      },
    });
    if (prop && !prop.deletedAt && prop.status === "ACTIVE") {
      propertySnapshot = {
        title: prop.title,
        city: prop.location?.city ?? null,
        askingPriceInr: Number(prop.price) || null,
        category: prop.category ?? null,
      };
    }
  }

  const now = new Date();
  const id = `hlapp_${randomUUID()}`;
  const applicationRef = generateNonSequentialApplicationRef();

  const consents: LoanConsentRecord[] = [
    {
      consentType: "LOAN_PROCESSING",
      version: input.consents.consentVersion,
      granted: true,
      purposeText:
        "Process my home loan assistance enquiry, prepare indicative document checklists, and coordinate authorized partner review.",
      intendedRecipientScope: "property25 Home Loan Assistance Desk",
      sourceChannel: input.sourceContext,
      grantedAt: now,
      withdrawnAt: null,
    },
    {
      consentType: "PARTNER_SHARING",
      version: input.consents.consentVersion,
      granted: Boolean(input.consents.partnerSharingConsent),
      purposeText:
        "Share minimal application details with a single matched and authorized bank/NBFC partner for loan evaluation.",
      intendedRecipientScope: input.selectedPartnerId
        ? `Selected Lending Partner (${input.selectedPartnerId})`
        : "Single Authorized Lending Partner assigned after review",
      sourceChannel: input.sourceContext,
      grantedAt: input.consents.partnerSharingConsent ? now : null,
      withdrawnAt: null,
    },
    {
      consentType: "COMMUNICATION_UPDATES",
      version: input.consents.consentVersion,
      granted: Boolean(input.consents.communicationUpdatesConsent),
      purposeText:
        "Receive transactional status updates regarding this home loan request (excludes unrelated marketing/WhatsApp blasts).",
      intendedRecipientScope: "property25 Transactional Notifications",
      sourceChannel: input.sourceContext,
      grantedAt: input.consents.communicationUpdatesConsent ? now : null,
      withdrawnAt: null,
    },
  ];

  const checklist = generateQualifiedDocumentChecklist({
    employmentType: input.minimalFinancialProfile.employmentType,
    loanPurpose: input.loanPurpose,
  });

  const doc: LoanApplicationDoc = {
    _id: id,
    id,
    applicationRef,
    idempotencyKey: input.idempotencyKey,
    applicantUserId: actor.userId,
    isGuestApplication: false,
    guestAccessTokenHash: null,
    propertyId: propertySnapshot ? (input.propertyId ?? null) : null,
    projectId: input.projectId ?? null,
    propertySnapshot,
    requestedLoanAmountInr: input.requestedLoanAmountInr,
    proposedDownPaymentInr: input.proposedDownPaymentInr ?? null,
    preferredTenureYears: input.preferredTenureYears,
    loanPurpose: input.loanPurpose,
    selectedPartnerId: input.selectedPartnerId ?? null,
    selectedProductId: input.selectedProductId ?? null,
    contactInfo: input.contactInfo,
    minimalFinancialProfile: input.minimalFinancialProfile,
    consents,
    status: "SUBMITTED",
    closureReason: null,
    assignedStaffUserId: null,
    assignedPartnerId: null,
    assignedPartnerCode: null,
    documentChecklist: checklist,
    sourceContext: input.sourceContext,
    lastPartnerUpdateAt: null,
    submittedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  await LoanApplicationModel.create(doc);

  await LoanApplicationEventModel.create({
    _id: `hlevt_${randomUUID()}`,
    id: `hlevt_${randomUUID()}`,
    applicationId: id,
    eventType: "SUBMITTED",
    actorType: "APPLICANT",
    actorId: actor.userId,
    previousStatus: "DRAFT",
    newStatus: "SUBMITTED",
    visibleToApplicant: true,
    applicantMessage:
      "Home loan assistance request submitted with recorded consent. Awaiting initial review (not a lender approval).",
    internalNotes: `Consents recorded: processing=true, partnerSharing=${input.consents.partnerSharingConsent}`,
    providerEventId: null,
    createdAt: now,
  });

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.application.submitted",
    entityType: "LoanApplication",
    entityId: id,
    nextState: {
      applicationRef,
      status: "SUBMITTED",
      loanPurpose: doc.loanPurpose,
      partnerSharingConsent: input.consents.partnerSharingConsent,
    },
  });

  return { application: doc, reusedIdempotent: false };
}

export async function listApplicantLoanApplications(
  actor: AuthorizationActor
): Promise<LoanApplicationDoc[]> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  assertHomeLoansModuleEnabled("Home Loan Tracking");
  await connectToMongoDB();

  const rows = await LoanApplicationModel.find({
    applicantUserId: actor.userId,
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return rows as LoanApplicationDoc[];
}

export async function getAuthorizedLoanApplicationDetail(
  actor: AuthorizationActor,
  applicationId: string
): Promise<{
  application: LoanApplicationDoc;
  events: Array<{
    id: string;
    eventType: string;
    previousStatus: string | null;
    newStatus: string | null;
    applicantMessage: string;
    internalNotes?: string | null;
    createdAt: Date;
  }>;
  referrals: Array<{
    id: string;
    partnerCode: string;
    adapterType: string;
    referralStatus: string;
    partnerReferenceId: string | null;
    partnerReportedStatus: string | null;
    sentAt: Date | null;
    acknowledgedAt: Date | null;
  }>;
}> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  assertHomeLoansModuleEnabled("Home Loan Application Detail");
  await connectToMongoDB();

  const app = await LoanApplicationModel.findById(applicationId).lean();
  if (!app) throw new HomeLoanNotFoundError("Loan application not found.");

  assertLoanApplicationReadAccess(actor, app as LoanApplicationDoc);

  const isAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    (hasPermission(actor, "admin:access_dashboard") &&
      hasPermission(actor, "admin:manage_system_settings"));

  const [events, referrals] = await Promise.all([
    LoanApplicationEventModel.find({
      applicationId: app.id,
      ...(isAdmin ? {} : { visibleToApplicant: true }),
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    LoanPartnerReferralModel.find({ applicationId: app.id })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return {
    application: app as LoanApplicationDoc,
    events: events.map((e) => ({
      id: e.id,
      eventType: e.eventType,
      previousStatus: e.previousStatus,
      newStatus: e.newStatus,
      applicantMessage: e.applicantMessage,
      ...(isAdmin ? { internalNotes: e.internalNotes } : {}),
      createdAt: e.createdAt,
    })),
    referrals: referrals.map((r) => ({
      id: r.id,
      partnerCode: r.partnerCode,
      adapterType: r.adapterType,
      referralStatus: r.referralStatus,
      partnerReferenceId: r.partnerReferenceId,
      partnerReportedStatus: r.partnerReportedStatus,
      sentAt: r.sentAt,
      acknowledgedAt: r.acknowledgedAt,
    })),
  };
}

/**
 * Phase 21 — DPDP Act & RBI 2025 Borrower Consent Withdrawal
 */
export async function withdrawLoanApplicationConsent(
  actor: AuthorizationActor,
  applicationId: string,
  rawInput: unknown
): Promise<LoanApplicationDoc> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  assertHomeLoansModuleEnabled("Consent Management");
  await connectToMongoDB();

  const input = withdrawConsentSchema.parse(rawInput);
  const app = await LoanApplicationModel.findById(applicationId).lean();
  if (!app) throw new HomeLoanNotFoundError("Loan application not found.");

  if (app.applicantUserId !== actor.userId && !actor.roles.includes("SUPER_ADMIN")) {
    throw new AuthorizationError(
      "Only the applicant may withdraw consent on this application.",
      403,
      "FORBIDDEN"
    );
  }

  const now = new Date();
  const updatedConsents = (app.consents ?? []).map((c) =>
    c.consentType === input.consentType
      ? { ...c, granted: false, withdrawnAt: now }
      : c
  );

  const shouldClose =
    input.consentType === "LOAN_PROCESSING" && app.status !== "CLOSED";

  const updated = (await LoanApplicationModel.findByIdAndUpdate(
    applicationId,
    {
      $set: {
        consents: updatedConsents,
        ...(shouldClose
          ? {
              status: "CLOSED",
              closureReason: "Applicant withdrew loan processing consent.",
            }
          : {}),
        updatedAt: now,
      },
    },
    { new: true }
  ).lean()) as LoanApplicationDoc;

  await LoanApplicationEventModel.create({
    _id: `hlevt_${randomUUID()}`,
    id: `hlevt_${randomUUID()}`,
    applicationId,
    eventType: "CONSENT_WITHDRAWN",
    actorType: "APPLICANT",
    actorId: actor.userId,
    previousStatus: app.status,
    newStatus: updated.status,
    visibleToApplicant: true,
    applicantMessage: `Consent withdrawn for ${input.consentType}.${shouldClose ? " Application closed per borrower request." : ""}`,
    internalNotes: input.reason,
    providerEventId: null,
    createdAt: now,
  });

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.application.consent_withdrawn",
    entityType: "LoanApplication",
    entityId: applicationId,
    nextState: { consentType: input.consentType, closed: shouldClose },
  });

  return updated;
}

export async function listAdminLoanApplications(
  actor: AuthorizationActor,
  options?: { status?: string }
): Promise<LoanApplicationDoc[]> {
  assertHomeLoansAdminAccess(actor, "Home Loan Applications");
  await connectToMongoDB();

  const filter: Record<string, unknown> = {};
  if (options?.status && options.status !== "ALL") {
    filter.status = options.status;
  }

  const rows = await LoanApplicationModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return rows as LoanApplicationDoc[];
}

export async function adminUpdateLoanApplication(
  actor: AuthorizationActor,
  applicationId: string,
  rawInput: unknown
): Promise<LoanApplicationDoc> {
  assertHomeLoansAdminAccess(actor, "Home Loan Applications");
  await connectToMongoDB();

  const app = await LoanApplicationModel.findById(applicationId).lean();
  if (!app) throw new HomeLoanNotFoundError("Loan application not found.");

  const input = adminUpdateLoanApplicationSchema.parse(rawInput);

  if (input.status) {
    // Partner-acknowledged status can ONLY come from a verified partner callback, not manual guessing!
    if (input.status === "PARTNER_ACKNOWLEDGED") {
      throw new HomeLoanValidationError(
        "PARTNER_ACKNOWLEDGED can only be recorded from a verified partner response/callback.",
        "FORBIDDEN_MANUAL_PARTNER_STATUS"
      );
    }
    assertValidApplicationTransition(app.status, input.status);
  }

  const now = new Date();
  const patch: Record<string, unknown> = { updatedAt: now };
  if (input.status) patch.status = input.status;
  if (input.assignedStaffUserId !== undefined) {
    patch.assignedStaffUserId = input.assignedStaffUserId;
  }
  if (input.closureReason !== undefined) patch.closureReason = input.closureReason;

  const updated = (await LoanApplicationModel.findByIdAndUpdate(
    applicationId,
    { $set: patch },
    { new: true }
  ).lean()) as LoanApplicationDoc;

  await LoanApplicationEventModel.create({
    _id: `hlevt_${randomUUID()}`,
    id: `hlevt_${randomUUID()}`,
    applicationId,
    eventType: input.status ? "STATUS_CHANGED" : "STAFF_ASSIGNED",
    actorType: "SUPER_ADMIN",
    actorId: actor.userId,
    previousStatus: app.status,
    newStatus: updated.status,
    visibleToApplicant: Boolean(input.status || input.applicantMessage),
    applicantMessage:
      input.applicantMessage ??
      `Application status updated to ${updated.status.replaceAll("_", " ")}.`,
    internalNotes: input.internalNotes,
    providerEventId: null,
    createdAt: now,
  });

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.application.updated",
    entityType: "LoanApplication",
    entityId: applicationId,
    previousState: { status: app.status },
    nextState: { status: updated.status },
  });

  return updated;
}

/**
 * Phase 29, 30 & 32 — Controlled Consent-Verified Single-Partner Referral:
 * - Strictly validates active `PARTNER_SHARING` consent (NEVER broadcasts without consent!).
 * - Confirms partner is `CONTRACTED_PARTNER`, `INTEGRATION_CONFIGURED`, or `ACTIVE_FOR_AUTHORIZED_REFERRALS`.
 * - Verifies partner city coverage before transmission.
 * - Prevents duplicate referrals via unique `idempotencyKey`.
 * - Transmits strictly minimized non-KYC fields only.
 */
export async function referApplicationToAuthorizedPartner(
  actor: AuthorizationActor,
  applicationId: string,
  rawInput: unknown
): Promise<{
  referral: LoanPartnerReferralDoc;
  application: LoanApplicationDoc;
  reusedIdempotent: boolean;
}> {
  assertHomeLoansAdminAccess(actor, "Partner Loan Referral");
  await connectToMongoDB();

  const input = referLoanApplicationSchema.parse(rawInput);

  // Idempotency check prevents duplicate transmissions on network retry!
  const existingRef = await LoanPartnerReferralModel.findOne({
    idempotencyKey: input.idempotencyKey,
  }).lean();
  if (existingRef) {
    const appDoc = (await LoanApplicationModel.findById(
      existingRef.applicationId
    ).lean()) as LoanApplicationDoc;
    return {
      referral: existingRef as LoanPartnerReferralDoc,
      application: appDoc,
      reusedIdempotent: true,
    };
  }

  const [app, partner] = await Promise.all([
    LoanApplicationModel.findById(applicationId).lean(),
    LendingPartnerModel.findById(input.partnerId).lean(),
  ]);

  if (!app) throw new HomeLoanNotFoundError("Loan application not found.");
  if (!partner) throw new HomeLoanNotFoundError("Lending partner not found.");

  // 1. Verify active granular PARTNER_SHARING consent (never withdrawn!)
  const sharingConsent = (app.consents ?? []).find(
    (c) => c.consentType === "PARTNER_SHARING" && c.granted && !c.withdrawnAt
  );
  if (!sharingConsent) {
    throw new HomeLoanConsentError(
      "Cannot refer application: active applicant PARTNER_SHARING consent is missing or withdrawn."
    );
  }

  // 2. Verify partner eligibility & city coverage
  if (
    partner.partnershipStatus === "INFORMATIONAL_LISTING" ||
    partner.partnershipStatus === "UNDER_REVIEW"
  ) {
    throw new HomeLoanValidationError(
      `Partner "${partner.publicName}" is in "${partner.partnershipStatus}" status and is not authorized for referrals.`,
      "PARTNER_NOT_AUTHORIZED"
    );
  }

  const applicantCity = app.minimalFinancialProfile?.city?.trim().toLowerCase();
  if (
    applicantCity &&
    partner.supportedCities.length > 0 &&
    !partner.supportedCities.some((c) => c.toLowerCase() === applicantCity)
  ) {
    throw new HomeLoanValidationError(
      `Partner "${partner.publicName}" does not cover applicant city "${app.minimalFinancialProfile.city}".`,
      "PARTNER_CITY_UNSUPPORTED"
    );
  }

  // Ensure application state allows moving to REFERRED_TO_PARTNER
  if (app.status === "CLOSED") {
    throw new HomeLoanConflictError("Cannot refer a closed loan application.");
  }

  const adapter = resolveLenderPartnerAdapter(partner);
  const result = await adapter.submitReferral({
    applicationRef: app.applicationRef,
    idempotencyKey: input.idempotencyKey,
    partnerCode: partner.partnerCode,
    requestedLoanAmountInr: app.requestedLoanAmountInr,
    preferredTenureYears: app.preferredTenureYears,
    loanPurpose: app.loanPurpose,
    applicantCity: app.minimalFinancialProfile.city,
    employmentType: app.minimalFinancialProfile.employmentType,
    consentVersion: sharingConsent.version,
    consentGrantedAtIso: sharingConsent.grantedAt
      ? new Date(sharingConsent.grantedAt).toISOString()
      : new Date().toISOString(),
  });

  const now = new Date();
  const refId = `hlref_${randomUUID()}`;
  const referralDoc: LoanPartnerReferralDoc = {
    _id: refId,
    id: refId,
    idempotencyKey: input.idempotencyKey,
    applicationId: app.id,
    applicationRef: app.applicationRef,
    partnerId: partner.id,
    partnerCode: partner.partnerCode,
    adapterType: result.adapterType,
    consentRecordSnapshot: sharingConsent,
    transmittedFieldNames: [
      "applicationRef",
      "requestedLoanAmountInr",
      "preferredTenureYears",
      "loanPurpose",
      "applicantCity",
      "employmentType",
      "consentVersion",
    ],
    partnerReferenceId: result.partnerReferenceId,
    referralStatus: result.referralStatus,
    partnerReportedStatus: null,
    lastResponseSummary: result.summary,
    attemptCount: 1,
    sentByAdminId: actor.userId,
    sentAt: now,
    acknowledgedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await LoanPartnerReferralModel.create(referralDoc);

  const updatedApp = (await LoanApplicationModel.findByIdAndUpdate(
    app.id,
    {
      $set: {
        status: "REFERRED_TO_PARTNER",
        assignedPartnerId: partner.id,
        assignedPartnerCode: partner.partnerCode,
        updatedAt: now,
      },
    },
    { new: true }
  ).lean()) as LoanApplicationDoc;

  await LoanApplicationEventModel.create({
    _id: `hlevt_${randomUUID()}`,
    id: `hlevt_${randomUUID()}`,
    applicationId: app.id,
    eventType: "REFERRAL_SENT",
    actorType: "SUPER_ADMIN",
    actorId: actor.userId,
    previousStatus: app.status,
    newStatus: "REFERRED_TO_PARTNER",
    visibleToApplicant: true,
    applicantMessage: `Application referred with your recorded consent to ${partner.publicName}. Awaiting lender acknowledgment (not yet approved).`,
    internalNotes: `${input.notes} | Adapter: ${result.adapterType} | Ref: ${result.partnerReferenceId ?? "N/A"}`,
    providerEventId: null,
    createdAt: now,
  });

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.referral.created",
    entityType: "LoanPartnerReferral",
    entityId: refId,
    nextState: {
      applicationId: app.id,
      partnerCode: partner.partnerCode,
      adapterType: result.adapterType,
      partnerReferenceId: result.partnerReferenceId,
    },
  });

  return { referral: referralDoc, application: updatedApp, reusedIdempotent: false };
}

/**
 * Phase 31 — Signed Partner Callback Webhook Processor:
 * - Verifies constant-time HMAC-SHA256 signature over exact raw body bytes (`X-LSF-Partner-Signature`).
 * - Rejects unknown applications or cross-partner spoofing without leaking borrower PII!
 * - Deduplicates via unique `providerEventId`.
 * - Enforces out-of-order safe status transitions.
 */
export async function processPartnerWebhookCallback(params: {
  partnerCode: string;
  rawBody: string;
  signatureHeader: string | null;
}): Promise<{
  ok: boolean;
  outcome: "PROCESSED" | "IGNORED_DUPLICATE" | "IGNORED_OUT_OF_ORDER";
  applicationStatus?: string;
}> {
  assertHomeLoansModuleEnabled("Partner Lender Callback");
  await connectToMongoDB();

  const partner = await LendingPartnerModel.findOne({
    partnerCode: params.partnerCode.trim().toUpperCase(),
  }).lean();
  if (!partner) {
    throw new HomeLoanDomainError(
      "INVALID_CALLBACK",
      "Webhook callback authentication failed.",
      401
    );
  }

  const adapter = resolveLenderPartnerAdapter(partner);
  const sigValid = adapter.verifyCallbackSignature(
    params.rawBody,
    params.signatureHeader,
    partner
  );
  if (!sigValid) {
    throw new HomeLoanDomainError(
      "INVALID_CALLBACK_SIGNATURE",
      "Invalid partner callback signature.",
      401
    );
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(params.rawBody);
  } catch {
    throw new HomeLoanValidationError("Callback body must be valid JSON.");
  }

  const payload = partnerCallbackPayloadSchema.parse(parsedRaw);

  // Deduplication check via unique providerEventId
  const existingEvent = await LoanApplicationEventModel.findOne({
    providerEventId: `${partner.partnerCode}:${payload.eventId}`,
  }).lean();
  if (existingEvent) {
    return { ok: true, outcome: "IGNORED_DUPLICATE" };
  }

  // Strictly scope lookup to THIS partner's referral (prevents Partner B updating Partner A's application!)
  const referral = await LoanPartnerReferralModel.findOne({
    partnerId: partner.id,
    applicationRef: payload.applicationRef,
    partnerReferenceId: payload.partnerReferenceId,
  }).lean();
  if (!referral) {
    throw new HomeLoanNotFoundError("Referenced partner referral was not found.");
  }

  const app = await LoanApplicationModel.findById(referral.applicationId).lean();
  if (!app) {
    throw new HomeLoanNotFoundError("Referenced application was not found.");
  }

  const transition = resolvePartnerCallbackStatusTransition(
    app.status,
    payload.reportedStatus
  );
  if (transition.outcome === "IGNORE_OUT_OF_ORDER") {
    return {
      ok: true,
      outcome: "IGNORED_OUT_OF_ORDER",
      applicationStatus: app.status,
    };
  }
  if (transition.outcome === "INVALID") {
    throw new HomeLoanConflictError("Callback status transition is not valid for current state.");
  }

  const now = new Date();
  await LoanPartnerReferralModel.updateOne(
    { _id: referral.id },
    {
      $set: {
        referralStatus: payload.reportedStatus,
        partnerReportedStatus: payload.reportedStatus,
        lastResponseSummary: payload.applicantSafeMessage,
        ...(payload.reportedStatus === "ACKNOWLEDGED" ? { acknowledgedAt: now } : {}),
        updatedAt: now,
      },
    }
  );

  await LoanApplicationModel.updateOne(
    { _id: app.id },
    {
      $set: {
        status: transition.targetStatus,
        lastPartnerUpdateAt: now,
        updatedAt: now,
      },
    }
  );

  await LoanApplicationEventModel.create({
    _id: `hlevt_${randomUUID()}`,
    id: `hlevt_${randomUUID()}`,
    applicationId: app.id,
    eventType: "PARTNER_CALLBACK_RECEIVED",
    actorType: "PARTNER_CALLBACK",
    actorId: partner.id,
    previousStatus: app.status,
    newStatus: transition.targetStatus,
    visibleToApplicant: true,
    applicantMessage: payload.applicantSafeMessage,
    internalNotes: `Signed partner callback from ${partner.partnerCode} (${payload.eventId})`,
    providerEventId: `${partner.partnerCode}:${payload.eventId}`,
    createdAt: now,
  });

  await recordHomeLoanAudit({
    actorId: null,
    action: "home_loans.partner_callback.processed",
    entityType: "LoanApplication",
    entityId: app.id,
    previousState: { status: app.status },
    nextState: {
      status: transition.targetStatus,
      partnerCode: partner.partnerCode,
      reportedStatus: payload.reportedStatus,
    },
  });

  return {
    ok: true,
    outcome: "PROCESSED",
    applicationStatus: transition.targetStatus,
  };
}

/**
 * Phase 38 — Factual Operational Report:
 * Zero fake approvals, zero fake disbursements, zero invented commissions!
 */
export async function getHomeLoansOperationalReport(actor: AuthorizationActor) {
  assertHomeLoansAdminAccess(actor, "Home Loans Operational Reports");
  await connectToMongoDB();

  const [applications, partners, products, referrals] = await Promise.all([
    LoanApplicationModel.find({}).lean(),
    LendingPartnerModel.find({}).lean(),
    BankLoanProductModel.find({}).lean(),
    LoanPartnerReferralModel.find({}).lean(),
  ]);

  const now = new Date();
  const statusDistribution: Record<string, number> = {};
  for (const app of applications) {
    statusDistribution[app.status] = (statusDistribution[app.status] ?? 0) + 1;
  }

  const publishedProducts = products.filter(
    (p) => p.publicationStatus === "VERIFIED_PUBLISHED"
  );
  const stalePublishedProducts = publishedProducts.filter(
    (p) => evaluateLoanProductRateStatus(p, now).rateStatus !== "VERIFIED_CURRENT"
  );

  return {
    generatedAt: now.toISOString(),
    metrics: {
      applicationsSubmitted: applications.length,
      applicationsPendingReview:
        (statusDistribution.SUBMITTED ?? 0) +
        (statusDistribution.INTERNAL_REVIEW ?? 0),
      partnerReferralsSent: referrals.length,
      partnerAcknowledgmentsConfirmed: referrals.filter(
        (r) => r.referralStatus === "ACKNOWLEDGED"
      ).length,
      additionalInfoRequiredCount:
        statusDistribution.ADDITIONAL_INFORMATION_REQUIRED ?? 0,
      closedApplicationsCount: statusDistribution.CLOSED ?? 0,
      registeredPartnersCount: partners.length,
      contractedOrActivePartnersCount: partners.filter((p) =>
        [
          "CONTRACTED_PARTNER",
          "INTEGRATION_CONFIGURED",
          "ACTIVE_FOR_AUTHORIZED_REFERRALS",
        ].includes(p.partnershipStatus)
      ).length,
      publishedProductsCount: publishedProducts.length,
      staleOrUnavailableRateProductsCount: stalePublishedProducts.length,
      statusDistribution,
    },
    disclaimer:
      "Factual operational counts only. property25 does not underwrite loans, fabricate sanction approvals, or project referral commission revenue.",
  };
}

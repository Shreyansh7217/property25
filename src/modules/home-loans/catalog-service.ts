import { randomUUID } from "node:crypto";
import type { AuthorizationActor } from "@/lib/auth/session";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  BankLoanProductModel,
  LendingPartnerModel,
  type BankLoanProductDoc,
  type LendingPartnerDoc,
  type LoanProductCategory,
  type LoanProductVersionSnapshot,
} from "@/models/HomeLoan";
import {
  createLendingPartnerSchema,
  createLoanProductSchema,
  updateLendingPartnerSchema,
  updateLoanProductSchema,
} from "@/validations/home-loans";
import { recordHomeLoanAudit } from "@/modules/home-loans/audit";
import {
  compareVerifiedLoanProducts,
  type VerifiedLoanComparisonOutput,
} from "@/modules/home-loans/eligibility-and-comparison";
import {
  HomeLoanConflictError,
  HomeLoanNotFoundError,
  HomeLoanValidationError,
} from "@/modules/home-loans/errors";
import {
  assertHomeLoansAdminAccess,
  assertHomeLoansModuleEnabled,
} from "@/modules/home-loans/rollout-gate";

/**
 * property25 — BE-10 Lending Partner & Home Loan Product Catalog Service
 * (Phases 12, 13, 14, 15, 16, 17, 18, 33).
 */

export async function createLendingPartner(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<LendingPartnerDoc> {
  assertHomeLoansAdminAccess(actor, "Lending Partner Catalog");
  await connectToMongoDB();

  const input = createLendingPartnerSchema.parse(rawInput);

  const existing = await LendingPartnerModel.findOne({
    partnerCode: input.partnerCode,
  }).lean();
  if (existing) {
    throw new HomeLoanConflictError(
      `Lending partner code "${input.partnerCode}" already exists.`,
      "PARTNER_CODE_EXISTS"
    );
  }

  const now = new Date();
  const id = `lp_${randomUUID()}`;
  const doc: LendingPartnerDoc = {
    _id: id,
    id,
    partnerCode: input.partnerCode,
    legalName: input.legalName,
    publicName: input.publicName,
    lenderType: input.lenderType,
    officialWebsiteUrl: input.officialWebsiteUrl,
    approvedLogoAssetUrl: input.logoRightsVerified
      ? (input.approvedLogoAssetUrl ?? null)
      : null,
    logoRightsVerified: input.logoRightsVerified,
    regulatoryIdentity: input.regulatoryIdentity ?? null,
    partnershipStatus: input.partnershipStatus,
    approvedIntegrationCapabilities: input.approvedIntegrationCapabilities,
    supportedCities: input.supportedCities.map((c) => c.trim()),
    supportedPropertyCategories: input.supportedPropertyCategories.map((c) => c.trim()),
    publicContactChannel: input.publicContactChannel ?? null,
    commercialDisclosureText:
      input.commercialDisclosureText ??
      (input.partnershipStatus === "INFORMATIONAL_LISTING"
        ? "Informational listing compiled from official public source. No active partnership or commission arrangement."
        : "Authorized lending partner workflow subject to written agreement. Final sanction remains solely with the lending institution."),
    sourceUrl: input.sourceUrl,
    lastVerifiedAt: now,
    adapterKey: input.adapterKey,
    webhookSecretEnvKey: input.webhookSecretEnvKey ?? null,
    isTestFixture: input.isTestFixture,
    createdById: actor.userId,
    updatedById: actor.userId,
    createdAt: now,
    updatedAt: now,
  };

  await LendingPartnerModel.create(doc);

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.partner.created",
    entityType: "LendingPartner",
    entityId: id,
    nextState: {
      partnerCode: doc.partnerCode,
      publicName: doc.publicName,
      partnershipStatus: doc.partnershipStatus,
      isTestFixture: doc.isTestFixture,
    },
  });

  return doc;
}

export async function updateLendingPartner(
  actor: AuthorizationActor,
  partnerId: string,
  rawInput: unknown
): Promise<LendingPartnerDoc> {
  assertHomeLoansAdminAccess(actor, "Lending Partner Catalog");
  await connectToMongoDB();

  const existing = await LendingPartnerModel.findById(partnerId).lean();
  if (!existing) throw new HomeLoanNotFoundError("Lending partner not found.");

  const input = updateLendingPartnerSchema.parse(rawInput);
  const patch: Record<string, unknown> = {
    updatedById: actor.userId,
    updatedAt: new Date(),
  };
  if (input.partnershipStatus !== undefined) patch.partnershipStatus = input.partnershipStatus;
  if (input.approvedIntegrationCapabilities !== undefined) {
    patch.approvedIntegrationCapabilities = input.approvedIntegrationCapabilities;
  }
  if (input.supportedCities !== undefined) patch.supportedCities = input.supportedCities;
  if (input.commercialDisclosureText !== undefined) {
    patch.commercialDisclosureText = input.commercialDisclosureText;
  }
  if (input.adapterKey !== undefined) patch.adapterKey = input.adapterKey;

  const updated = (await LendingPartnerModel.findByIdAndUpdate(
    partnerId,
    { $set: patch },
    { new: true }
  ).lean()) as LendingPartnerDoc;

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.partner.updated",
    entityType: "LendingPartner",
    entityId: partnerId,
    previousState: { partnershipStatus: existing.partnershipStatus },
    nextState: { ...patch, reason: input.reason },
  });

  return updated;
}

export async function listAdminLendingPartners(
  actor: AuthorizationActor
): Promise<LendingPartnerDoc[]> {
  assertHomeLoansAdminAccess(actor, "Lending Partner Catalog");
  await connectToMongoDB();
  const rows = await LendingPartnerModel.find({}).sort({ createdAt: -1 }).lean();
  return rows as LendingPartnerDoc[];
}

export async function createLoanProductDraft(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<BankLoanProductDoc> {
  assertHomeLoansAdminAccess(actor, "Home Loan Product Catalog");
  await connectToMongoDB();

  const input = createLoanProductSchema.parse(rawInput);

  const [partner, duplicate] = await Promise.all([
    LendingPartnerModel.findById(input.partnerId).lean(),
    BankLoanProductModel.findOne({ productCode: input.productCode }).lean(),
  ]);

  if (!partner) {
    throw new HomeLoanValidationError(
      "Referenced lending partner does not exist.",
      "UNSUPPORTED_LENDER"
    );
  }
  if (duplicate) {
    throw new HomeLoanConflictError(
      `Loan product code "${input.productCode}" already exists.`,
      "DUPLICATE_PRODUCT_CODE"
    );
  }

  const now = new Date();
  const id = `hlp_${randomUUID()}`;
  const effectiveDate = input.effectiveDate ? new Date(input.effectiveDate) : null;
  const lastVerifiedAt = input.lastVerifiedAt ? new Date(input.lastVerifiedAt) : null;

  const initialSnapshot: LoanProductVersionSnapshot = {
    versionNumber: 1,
    advertisedRateMinPct: input.advertisedRateMinPct ?? null,
    advertisedRateMaxPct: input.advertisedRateMaxPct ?? null,
    processingFeeSummary: input.processingFeeSummary,
    officialSourceUrl: input.officialSourceUrl,
    effectiveDate,
    verifiedAt: lastVerifiedAt,
    changeReason: input.changeReason,
    actorId: actor.userId,
    recordedAt: now,
  };

  // NEVER auto-publish new products — always starts in DRAFT!
  const doc: BankLoanProductDoc = {
    _id: id,
    id,
    productCode: input.productCode,
    partnerId: partner.id,
    partnerCode: partner.partnerCode,
    partnerPublicName: partner.publicName,
    productName: input.productName,
    productCategory: input.productCategory,
    interestType: input.interestType,
    advertisedRateMinPct: input.advertisedRateMinPct ?? null,
    advertisedRateMaxPct: input.advertisedRateMaxPct ?? null,
    benchmarkName: input.benchmarkName ?? null,
    minTenureYears: input.minTenureYears,
    maxTenureYears: input.maxTenureYears,
    minLoanAmountInr: input.minLoanAmountInr ?? null,
    maxLoanAmountInr: input.maxLoanAmountInr ?? null,
    processingFeeSummary: input.processingFeeSummary,
    otherChargesSummary: input.otherChargesSummary ?? null,
    eligibilitySummary: input.eligibilitySummary,
    kfsOfficialUrl: input.kfsOfficialUrl ?? null,
    officialSourceUrl: input.officialSourceUrl,
    effectiveDate,
    lastVerifiedAt,
    staleAfterDays: input.staleAfterDays,
    publicationStatus: "DRAFT",
    isSponsoredPlacement: input.isSponsoredPlacement,
    sponsoredLabel: input.isSponsoredPlacement
      ? (input.sponsoredLabel ?? "Sponsored")
      : null,
    versionNumber: 1,
    versionHistory: [initialSnapshot],
    createdById: actor.userId,
    reviewedById: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await BankLoanProductModel.create(doc);

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action: "home_loans.product.created",
    entityType: "BankLoanProduct",
    entityId: id,
    nextState: {
      productCode: doc.productCode,
      partnerCode: doc.partnerCode,
      publicationStatus: doc.publicationStatus,
      versionNumber: 1,
    },
  });

  return doc;
}

/**
 * Phase 16 — Controlled Rate Refresh & Review Workflow:
 * Appends an immutable version snapshot whenever rates, fees, source URL, or
 * publication status change. Requires valid official source URL before publishing.
 */
export async function updateLoanProductWithRateReview(
  actor: AuthorizationActor,
  productId: string,
  rawInput: unknown
): Promise<BankLoanProductDoc> {
  assertHomeLoansAdminAccess(actor, "Home Loan Product Catalog");
  await connectToMongoDB();

  const existing = await BankLoanProductModel.findById(productId).lean();
  if (!existing) throw new HomeLoanNotFoundError("Loan product not found.");

  const input = updateLoanProductSchema.parse(rawInput);

  const nextMin =
    input.advertisedRateMinPct !== undefined
      ? input.advertisedRateMinPct
      : existing.advertisedRateMinPct;
  const nextMax =
    input.advertisedRateMaxPct !== undefined
      ? input.advertisedRateMaxPct
      : existing.advertisedRateMaxPct;

  if (nextMin !== null && nextMax !== null && nextMax < nextMin) {
    throw new HomeLoanValidationError(
      "Maximum advertised rate cannot be less than minimum advertised rate."
    );
  }

  const nextSource = input.officialSourceUrl ?? existing.officialSourceUrl;
  const nextVerifiedAt =
    input.lastVerifiedAt !== undefined
      ? input.lastVerifiedAt
        ? new Date(input.lastVerifiedAt)
        : null
      : existing.lastVerifiedAt;

  if (input.publicationStatus === "VERIFIED_PUBLISHED") {
    if (!nextSource || !nextSource.startsWith("https://")) {
      throw new HomeLoanValidationError(
        "A valid official HTTPS source URL is required before publishing a loan product."
      );
    }
  }

  const now = new Date();
  const nextVersionNumber = (existing.versionNumber ?? 1) + 1;
  const nextEffectiveDate =
    input.effectiveDate !== undefined
      ? input.effectiveDate
        ? new Date(input.effectiveDate)
        : null
      : existing.effectiveDate;

  const snapshot: LoanProductVersionSnapshot = {
    versionNumber: nextVersionNumber,
    advertisedRateMinPct: nextMin,
    advertisedRateMaxPct: nextMax,
    processingFeeSummary: input.processingFeeSummary ?? existing.processingFeeSummary,
    officialSourceUrl: nextSource,
    effectiveDate: nextEffectiveDate,
    verifiedAt: nextVerifiedAt,
    changeReason: input.changeReason,
    actorId: actor.userId,
    recordedAt: now,
  };

  const nextHistory = [
    ...(Array.isArray(existing.versionHistory) ? existing.versionHistory : []),
    snapshot,
  ];

  const updated = (await BankLoanProductModel.findByIdAndUpdate(
    productId,
    {
      $set: {
        advertisedRateMinPct: nextMin,
        advertisedRateMaxPct: nextMax,
        processingFeeSummary:
          input.processingFeeSummary ?? existing.processingFeeSummary,
        officialSourceUrl: nextSource,
        effectiveDate: nextEffectiveDate,
        lastVerifiedAt: nextVerifiedAt,
        publicationStatus: input.publicationStatus ?? existing.publicationStatus,
        versionNumber: nextVersionNumber,
        versionHistory: nextHistory,
        reviewedById:
          input.publicationStatus === "VERIFIED_PUBLISHED"
            ? actor.userId
            : existing.reviewedById,
        reviewedAt:
          input.publicationStatus === "VERIFIED_PUBLISHED"
            ? now
            : existing.reviewedAt,
        updatedAt: now,
      },
    },
    { new: true }
  ).lean()) as BankLoanProductDoc;

  await recordHomeLoanAudit({
    actorId: actor.userId,
    action:
      input.publicationStatus === "VERIFIED_PUBLISHED"
        ? "home_loans.product.published"
        : "home_loans.product.updated",
    entityType: "BankLoanProduct",
    entityId: productId,
    previousState: {
      versionNumber: existing.versionNumber,
      publicationStatus: existing.publicationStatus,
      advertisedRateMinPct: existing.advertisedRateMinPct,
    },
    nextState: {
      versionNumber: nextVersionNumber,
      publicationStatus: updated.publicationStatus,
      advertisedRateMinPct: updated.advertisedRateMinPct,
      changeReason: input.changeReason,
    },
  });

  return updated;
}

export async function listAdminLoanProducts(
  actor: AuthorizationActor
): Promise<BankLoanProductDoc[]> {
  assertHomeLoansAdminAccess(actor, "Home Loan Product Catalog");
  await connectToMongoDB();
  const rows = await BankLoanProductModel.find({}).sort({ createdAt: -1 }).lean();
  return rows as BankLoanProductDoc[];
}

export async function getGatedLoanProductComparison(params: {
  requestedLoanAmountInr: number;
  requestedTenureYears: number;
  city?: string | null;
  productCategory?: LoanProductCategory | null;
  sortBy?: "RATE_ASC" | "TENURE_DESC" | "RECENTLY_VERIFIED";
}): Promise<VerifiedLoanComparisonOutput> {
  assertHomeLoansModuleEnabled("Home Loan Product Catalog");
  await connectToMongoDB();

  const [products, partners] = await Promise.all([
    BankLoanProductModel.find({ publicationStatus: "VERIFIED_PUBLISHED" }).lean(),
    LendingPartnerModel.find({}).lean(),
  ]);

  const partnersById = new Map<string, LendingPartnerDoc>(
    partners.map((p) => [p.id, p as LendingPartnerDoc])
  );

  return compareVerifiedLoanProducts({
    products: products as BankLoanProductDoc[],
    partnersById,
    requestedLoanAmountInr: params.requestedLoanAmountInr,
    requestedTenureYears: params.requestedTenureYears,
    city: params.city,
    productCategory: params.productCategory,
    sortBy: params.sortBy,
  });
}

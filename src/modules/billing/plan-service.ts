import { randomUUID } from "node:crypto";
import type { AuthorizationActor } from "@/lib/auth/session";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  BillingAccountingConfigModel,
  CommercialPlanModel,
  CommercialPlanVersionModel,
  type BillingAccountingConfigDoc,
  type CommercialAccountType,
  type CommercialPlanDoc,
  type CommercialPlanVersionDoc,
  type PlanPublicationStatus,
} from "@/models/Monetization";
import {
  createCommercialPlanSchema,
  createPlanVersionSchema,
  updateAccountingConfigSchema,
  updatePlanMetadataSchema,
} from "@/validations/billing";
import { recordBillingAudit } from "@/modules/billing/audit";
import {
  BillingConflictError,
  BillingNotFoundError,
  BillingValidationError,
} from "@/modules/billing/errors";
import {
  assertBillingAdminAccess,
  assertMonetizationFeatureEnabled,
} from "@/modules/billing/rollout-gate";
import {
  getDefaultAccountingConfig,
  resolveIndianStateName,
  validateIndianGstin,
} from "@/modules/billing/tax-and-invoice";

export interface PlanWithCurrentVersion {
  plan: CommercialPlanDoc;
  currentVersion: CommercialPlanVersionDoc | null;
  versions?: CommercialPlanVersionDoc[];
}

function validatePlanVersionRules(input: {
  billingModel: string;
  baseAmountPaise: number;
  taxTreatment: string;
  gstRateBps?: number | null;
}): void {
  if (
    input.billingModel === "FREE_LISTING_POLICY" &&
    input.baseAmountPaise !== 0
  ) {
    throw new BillingValidationError(
      "FREE_LISTING_POLICY plans must have baseAmountPaise = 0."
    );
  }
  if (
    (input.taxTreatment === "TAX_EXCLUSIVE_GST" ||
      input.taxTreatment === "TAX_INCLUSIVE_GST") &&
    (input.gstRateBps === null || input.gstRateBps === undefined)
  ) {
    throw new BillingValidationError(
      "gstRateBps must be explicitly provided when taxTreatment is GST-based."
    );
  }
}

export async function createCommercialPlanDraft(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<PlanWithCurrentVersion> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Plan Management");
  await connectToMongoDB();

  const input = createCommercialPlanSchema.parse(rawInput);
  validatePlanVersionRules({
    billingModel: input.billingModel,
    baseAmountPaise: input.baseAmountPaise,
    taxTreatment: input.taxTreatment,
    gstRateBps: input.gstRateBps ?? null,
  });

  const existing = await CommercialPlanModel.findOne({
    internalCode: input.internalCode,
  }).lean();
  if (existing) {
    throw new BillingConflictError(
      `A commercial plan with internal code "${input.internalCode}" already exists.`,
      "PLAN_CODE_EXISTS"
    );
  }

  const now = new Date();
  const planId = `plan_${randomUUID()}`;
  const versionId = `planver_${randomUUID()}`;

  // NEVER auto-publish newly created plans — always starts as DRAFT!
  const planDoc: CommercialPlanDoc = {
    _id: planId,
    id: planId,
    internalCode: input.internalCode,
    publicName: input.publicName,
    description: input.description,
    eligibleAccountTypes: input.eligibleAccountTypes,
    billingModel: input.billingModel,
    currency: input.currency,
    publicationStatus: "DRAFT",
    currentVersionNumber: 1,
    currentVersionId: versionId,
    displayOrder: input.displayOrder,
    isTestFixture: input.isTestFixture,
    metadata: {},
    createdById: actor.userId,
    updatedById: actor.userId,
    createdAt: now,
    updatedAt: now,
  };

  const versionDoc: CommercialPlanVersionDoc = {
    _id: versionId,
    id: versionId,
    planId,
    planCode: input.internalCode,
    versionNumber: 1,
    baseAmountPaise: input.baseAmountPaise,
    currency: input.currency,
    taxTreatment: input.taxTreatment,
    sacCode: input.sacCode ?? null,
    gstRateBps: input.gstRateBps ?? null,
    billingInterval: input.billingInterval,
    durationDays: input.durationDays,
    entitlementSpec: input.entitlementSpec,
    effectiveFrom: input.effectiveFrom ? new Date(input.effectiveFrom) : now,
    effectiveUntil: input.effectiveUntil ? new Date(input.effectiveUntil) : null,
    supersededByVersionId: null,
    status: "ACTIVE",
    changeReason: input.changeReason,
    createdById: actor.userId,
    createdAt: now,
  };

  await CommercialPlanModel.create(planDoc);
  await CommercialPlanVersionModel.create(versionDoc);

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.plan.created",
    entityType: "CommercialPlan",
    entityId: planId,
    nextState: {
      internalCode: planDoc.internalCode,
      publicName: planDoc.publicName,
      publicationStatus: planDoc.publicationStatus,
      versionNumber: 1,
      baseAmountPaise: versionDoc.baseAmountPaise,
    },
  });

  return { plan: planDoc, currentVersion: versionDoc, versions: [versionDoc] };
}

/**
 * Phase 08 — Immutable Plan Versioning:
 * Creates a brand-new CommercialPlanVersion and marks the prior active version as SUPERSEDED
 * with an effectiveUntil timestamp. Never mutates historical versions or past invoices!
 */
export async function createNewPlanVersion(
  actor: AuthorizationActor,
  planId: string,
  rawInput: unknown
): Promise<PlanWithCurrentVersion> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Plan Management");
  await connectToMongoDB();

  const plan = await CommercialPlanModel.findById(planId).lean();
  if (!plan) {
    throw new BillingNotFoundError("Commercial plan not found.");
  }

  const input = createPlanVersionSchema.parse(rawInput);
  validatePlanVersionRules({
    billingModel: plan.billingModel,
    baseAmountPaise: input.baseAmountPaise,
    taxTreatment: input.taxTreatment,
    gstRateBps: input.gstRateBps ?? null,
  });

  const now = new Date();
  const nextVersionNumber = (plan.currentVersionNumber ?? 0) + 1;
  const newVersionId = `planver_${randomUUID()}`;
  const effectiveFrom = input.effectiveFrom ? new Date(input.effectiveFrom) : now;

  const versionDoc: CommercialPlanVersionDoc = {
    _id: newVersionId,
    id: newVersionId,
    planId: plan.id,
    planCode: plan.internalCode,
    versionNumber: nextVersionNumber,
    baseAmountPaise: input.baseAmountPaise,
    currency: plan.currency,
    taxTreatment: input.taxTreatment,
    sacCode: input.sacCode ?? null,
    gstRateBps: input.gstRateBps ?? null,
    billingInterval: input.billingInterval,
    durationDays: input.durationDays,
    entitlementSpec: input.entitlementSpec,
    effectiveFrom,
    effectiveUntil: input.effectiveUntil ? new Date(input.effectiveUntil) : null,
    supersededByVersionId: null,
    status: "ACTIVE",
    changeReason: input.changeReason,
    createdById: actor.userId,
    createdAt: now,
  };

  await CommercialPlanVersionModel.create(versionDoc);

  if (plan.currentVersionId) {
    await CommercialPlanVersionModel.updateOne(
      { _id: plan.currentVersionId },
      {
        $set: {
          status: "SUPERSEDED",
          effectiveUntil: effectiveFrom,
          supersededByVersionId: newVersionId,
        },
      }
    );
  }

  await CommercialPlanModel.updateOne(
    { _id: plan.id },
    {
      $set: {
        currentVersionNumber: nextVersionNumber,
        currentVersionId: newVersionId,
        updatedById: actor.userId,
        updatedAt: now,
      },
    }
  );

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.plan.version_created",
    entityType: "CommercialPlan",
    entityId: plan.id,
    previousState: {
      versionNumber: plan.currentVersionNumber,
      versionId: plan.currentVersionId,
    },
    nextState: {
      versionNumber: nextVersionNumber,
      versionId: newVersionId,
      baseAmountPaise: versionDoc.baseAmountPaise,
      changeReason: input.changeReason,
    },
  });

  return getAdminCommercialPlanDetail(actor, plan.id);
}

export async function updateCommercialPlanMetadata(
  actor: AuthorizationActor,
  planId: string,
  rawInput: unknown
): Promise<PlanWithCurrentVersion> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Plan Management");
  await connectToMongoDB();

  const plan = await CommercialPlanModel.findById(planId).lean();
  if (!plan) {
    throw new BillingNotFoundError("Commercial plan not found.");
  }

  const input = updatePlanMetadataSchema.parse(rawInput);

  if (input.publicationStatus === "APPROVED_FOR_PUBLIC") {
    const version = plan.currentVersionId
      ? await CommercialPlanVersionModel.findById(plan.currentVersionId).lean()
      : null;
    if (!version) {
      throw new BillingValidationError(
        "Plan cannot be approved for public catalog without an active plan version."
      );
    }
    if (plan.eligibleAccountTypes.length === 0 && !input.eligibleAccountTypes?.length) {
      throw new BillingValidationError(
        "At least one eligible account type is required before approving a plan."
      );
    }
  }

  const updates: Record<string, unknown> = {
    updatedById: actor.userId,
    updatedAt: new Date(),
  };
  if (input.publicName !== undefined) updates.publicName = input.publicName;
  if (input.description !== undefined) updates.description = input.description;
  if (input.eligibleAccountTypes !== undefined) {
    updates.eligibleAccountTypes = input.eligibleAccountTypes;
  }
  if (input.publicationStatus !== undefined) {
    updates.publicationStatus = input.publicationStatus;
  }
  if (input.displayOrder !== undefined) {
    updates.displayOrder = input.displayOrder;
  }

  await CommercialPlanModel.updateOne({ _id: plan.id }, { $set: updates });

  const auditAction =
    input.publicationStatus === "APPROVED_FOR_PUBLIC"
      ? "billing.plan.published"
      : input.publicationStatus === "ARCHIVED"
        ? "billing.plan.archived"
        : "billing.plan.updated";

  await recordBillingAudit({
    actorId: actor.userId,
    action: auditAction,
    entityType: "CommercialPlan",
    entityId: plan.id,
    previousState: {
      publicName: plan.publicName,
      publicationStatus: plan.publicationStatus,
    },
    nextState: {
      ...updates,
      reason: input.reason,
    },
  });

  return getAdminCommercialPlanDetail(actor, plan.id);
}

export async function listAdminCommercialPlans(
  actor: AuthorizationActor,
  options?: { status?: PlanPublicationStatus | "ALL" }
): Promise<PlanWithCurrentVersion[]> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Plan Management");
  await connectToMongoDB();

  const filter: Record<string, unknown> = {};
  if (options?.status && options.status !== "ALL") {
    filter.publicationStatus = options.status;
  }

  const plans = await CommercialPlanModel.find(filter)
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();

  const versionIds = plans
    .map((p) => p.currentVersionId)
    .filter((id): id is string => Boolean(id));

  const versions =
    versionIds.length > 0
      ? await CommercialPlanVersionModel.find({ _id: { $in: versionIds } }).lean()
      : [];
  const versionMap = new Map(versions.map((v) => [v.id, v as CommercialPlanVersionDoc]));

  return plans.map((p) => ({
    plan: p as CommercialPlanDoc,
    currentVersion: p.currentVersionId
      ? (versionMap.get(p.currentVersionId) ?? null)
      : null,
  }));
}

export async function getAdminCommercialPlanDetail(
  actor: AuthorizationActor,
  planId: string
): Promise<PlanWithCurrentVersion> {
  await assertBillingAdminAccess(actor, "subscriptions_management", "Plan Management");
  await connectToMongoDB();

  const plan = await CommercialPlanModel.findById(planId).lean();
  if (!plan) {
    throw new BillingNotFoundError("Commercial plan not found.");
  }

  const versions = await CommercialPlanVersionModel.find({ planId: plan.id })
    .sort({ versionNumber: -1 })
    .lean();

  const currentVersion =
    (versions.find((v) => v.id === plan.currentVersionId) as
      | CommercialPlanVersionDoc
      | undefined) ?? null;

  return {
    plan: plan as CommercialPlanDoc,
    currentVersion,
    versions: versions as CommercialPlanVersionDoc[],
  };
}

/**
 * Returns ONLY explicitly `APPROVED_FOR_PUBLIC` plans whose current version is active.
 * Strictly gated behind `payments_and_checkout` feature lock.
 * Never returns DRAFT or ARCHIVED plans!
 */
export async function listPublicApprovedPlans(options?: {
  accountType?: CommercialAccountType;
}): Promise<PlanWithCurrentVersion[]> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Pricing & Plans Catalog");
  await connectToMongoDB();

  const filter: Record<string, unknown> = {
    publicationStatus: "APPROVED_FOR_PUBLIC",
  };
  if (options?.accountType) {
    filter.eligibleAccountTypes = options.accountType;
  }

  const plans = await CommercialPlanModel.find(filter)
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();

  const now = new Date();
  const versionIds = plans
    .map((p) => p.currentVersionId)
    .filter((id): id is string => Boolean(id));

  const versions =
    versionIds.length > 0
      ? await CommercialPlanVersionModel.find({
          _id: { $in: versionIds },
          status: "ACTIVE",
        }).lean()
      : [];

  const versionMap = new Map(versions.map((v) => [v.id, v as CommercialPlanVersionDoc]));

  const results: PlanWithCurrentVersion[] = [];
  for (const plan of plans) {
    const v = plan.currentVersionId ? versionMap.get(plan.currentVersionId) : null;
    if (!v) continue;
    if (v.effectiveFrom > now) continue;
    if (v.effectiveUntil && v.effectiveUntil <= now) continue;
    results.push({
      plan: plan as CommercialPlanDoc,
      currentVersion: v,
    });
  }
  return results;
}

export async function getAdminAccountingConfig(
  actor: AuthorizationActor
): Promise<BillingAccountingConfigDoc> {
  await assertBillingAdminAccess(actor, "payments_and_checkout", "Accounting & Tax Configuration");
  return getDefaultAccountingConfig();
}

export async function updateAdminAccountingConfig(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<BillingAccountingConfigDoc> {
  await assertBillingAdminAccess(actor, "payments_and_checkout", "Accounting & Tax Configuration");
  await connectToMongoDB();

  const input = updateAccountingConfigSchema.parse(rawInput);

  if (input.gstRegistrationStatus === "REGISTERED_VERIFIED") {
    const check = validateIndianGstin(input.gstin, input.stateCode ?? null);
    if (!check.valid) {
      throw new BillingValidationError(
        check.reason ?? "Verified GST registration requires a valid 15-character GSTIN matching the seller state code."
      );
    }
    if (!input.legalSellerName || !input.billingAddressLine1) {
      throw new BillingValidationError(
        "Legal seller name and billing address are required when marking GST registration verified."
      );
    }
  }

  const previous = await getDefaultAccountingConfig();
  const resolvedStateName =
    input.stateName ?? resolveIndianStateName(input.stateCode ?? null);

  const nextDoc: BillingAccountingConfigDoc = {
    _id: "default",
    id: "default",
    legalSellerName: input.legalSellerName ?? null,
    tradeName: input.tradeName,
    billingAddressLine1: input.billingAddressLine1 ?? null,
    billingAddressLine2: input.billingAddressLine2 ?? null,
    city: input.city ?? null,
    stateCode: input.stateCode ?? null,
    stateName: resolvedStateName,
    pincode: input.pincode ?? null,
    gstin: input.gstin ?? null,
    gstRegistrationStatus: input.gstRegistrationStatus,
    invoicePrefix: input.invoicePrefix,
    creditNotePrefix: input.creditNotePrefix,
    defaultTaxTreatment: input.defaultTaxTreatment,
    defaultSacCode: input.defaultSacCode ?? null,
    defaultGstRateBps: input.defaultGstRateBps ?? null,
    eInvoicingApplicable: input.eInvoicingApplicable,
    paymentProvider: "RAZORPAY",
    // Hard safety: live mode can NEVER be flipped on via settings API without code/deployment approval
    liveModeApproved: false,
    billingSupportEmail: input.billingSupportEmail ?? null,
    refundPolicyUrl: input.refundPolicyUrl ?? null,
    gracePeriodDays: input.gracePeriodDays ?? null,
    freeListingPolicy: input.freeListingPolicy ?? previous.freeListingPolicy,
    updatedById: actor.userId,
    updatedAt: new Date(),
  };

  await BillingAccountingConfigModel.findOneAndUpdate(
    { _id: "default" },
    { $set: nextDoc },
    { upsert: true, new: true }
  );

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.accounting_config.updated",
    entityType: "BillingAccountingConfig",
    entityId: "default",
    previousState: {
      legalSellerName: previous.legalSellerName,
      gstRegistrationStatus: previous.gstRegistrationStatus,
      defaultTaxTreatment: previous.defaultTaxTreatment,
    },
    nextState: {
      legalSellerName: nextDoc.legalSellerName,
      gstRegistrationStatus: nextDoc.gstRegistrationStatus,
      defaultTaxTreatment: nextDoc.defaultTaxTreatment,
      reason: input.reason,
    },
  });

  return nextDoc;
}

import { randomUUID } from "node:crypto";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  CommercialEntitlementModel,
  FeaturedPromotionModel,
  type CommercialAccountType,
  type CommercialEntitlementDoc,
  type CommercialPurchaseDoc,
  type FeaturedPromotionDoc,
  type PromotionType,
} from "@/models/Monetization";
import { activatePromotionSchema } from "@/validations/billing";
import { recordBillingAudit } from "@/modules/billing/audit";
import {
  BillingConflictError,
  BillingNotFoundError,
  BillingQuotaExceededError,
  BillingValidationError,
} from "@/modules/billing/errors";
import {
  assertBillingAdminAccess,
  assertMonetizationFeatureEnabled,
  isMonetizationFeatureEnabled,
} from "@/modules/billing/rollout-gate";
import { getDefaultAccountingConfig } from "@/modules/billing/tax-and-invoice";

/**
 * property25 — BE-09 Entitlement, Listing Quota, Featured Promotion &
 * Controlled Sponsored Ranking Engine (Phases 09–15).
 */

export async function grantEntitlementsForVerifiedPurchase(params: {
  purchase: CommercialPurchaseDoc;
  subscriptionId?: string | null;
  actorId: string | null;
}): Promise<CommercialEntitlementDoc[]> {
  await connectToMongoDB();

  if (params.purchase.status !== "PAID") {
    throw new BillingValidationError(
      `Cannot grant entitlements for unverified purchase status "${params.purchase.status}".`,
      "PURCHASE_NOT_VERIFIED"
    );
  }

  const now = new Date();
  const validUntil = new Date(
    now.getTime() + params.purchase.planSnapshot.durationDays * 86_400_000
  );
  const spec = params.purchase.planSnapshot.entitlementSpec;
  const qty = Math.max(1, params.purchase.quantity);
  const granted: CommercialEntitlementDoc[] = [];

  const specsToGrant: Array<{
    suffix: string;
    capabilityType: CommercialEntitlementDoc["capabilityType"];
    units: number;
    featureCapabilityKey?: string | null;
    metadata?: Record<string, unknown>;
  }> = [];

  if (spec.activeListingSlots > 0) {
    specsToGrant.push({
      suffix: "listing_slots",
      capabilityType:
        params.purchase.planSnapshot.billingModel === "ADD_ON"
          ? "ADD_ON_SLOTS"
          : "ACTIVE_LISTING_SLOTS",
      units: spec.activeListingSlots * qty,
      metadata: {
        allowedCategories: spec.allowedCategories,
        allowedPurposes: spec.allowedPurposes,
        pendingCountsTowardQuota: spec.pendingCountsTowardQuota,
      },
    });
  }

  if (spec.featuredListingCredits > 0) {
    specsToGrant.push({
      suffix: "featured_credits",
      capabilityType: "FEATURED_LISTING_CREDITS",
      units: spec.featuredListingCredits * qty,
      metadata: {
        promotionDurationDays: spec.promotionDurationDays || 14,
        promotionType: spec.promotionType ?? "FEATURED_LISTING",
      },
    });
  }

  for (const key of spec.featureCapabilityKeys) {
    specsToGrant.push({
      suffix: `feature_${key}`,
      capabilityType: "FEATURE_ACCESS",
      units: 1,
      featureCapabilityKey: key,
    });
  }

  for (const item of specsToGrant) {
    const entitlementCode = `purchase:${params.purchase.id}:${item.suffix}`;
    const existing = await CommercialEntitlementModel.findOne({
      entitlementCode,
    }).lean();
    if (existing) {
      granted.push(existing as CommercialEntitlementDoc);
      continue;
    }

    const id = `ent_${randomUUID()}`;
    const doc: CommercialEntitlementDoc = {
      _id: id,
      id,
      entitlementCode,
      ownerUserId: params.purchase.purchaserUserId,
      organizationId: params.purchase.organizationId,
      purchaseId: params.purchase.id,
      subscriptionId: params.subscriptionId ?? params.purchase.subscriptionId ?? null,
      planVersionId: params.purchase.planVersionId,
      capabilityType: item.capabilityType,
      featureCapabilityKey: item.featureCapabilityKey ?? null,
      totalUnits: item.units,
      consumedUnits: 0,
      reservedUnits: 0,
      status: "ACTIVE",
      validFrom: now,
      validUntil,
      consumedResources: [],
      metadata: item.metadata ?? {},
      createdAt: now,
      updatedAt: now,
    };

    try {
      await CommercialEntitlementModel.create(doc);
      granted.push(doc);
      await recordBillingAudit({
        actorId: params.actorId,
        action: "billing.entitlement.granted",
        entityType: "CommercialEntitlement",
        entityId: doc.id,
        nextState: {
          entitlementCode: doc.entitlementCode,
          capabilityType: doc.capabilityType,
          totalUnits: doc.totalUnits,
          purchaseId: doc.purchaseId,
        },
      });
    } catch (err: unknown) {
      if (
        err &&
        typeof err === "object" &&
        "code" in err &&
        (err as { code?: number }).code === 11000
      ) {
        const dup = await CommercialEntitlementModel.findOne({
          entitlementCode,
        }).lean();
        if (dup) granted.push(dup as CommercialEntitlementDoc);
      } else {
        throw err;
      }
    }
  }

  return granted;
}

export async function revokeEntitlementsForPurchase(params: {
  purchaseId: string;
  targetStatus: "REFUNDED" | "REVOKED" | "EXPIRED";
  actorId: string | null;
  reason: string;
}): Promise<number> {
  await connectToMongoDB();
  const res = await CommercialEntitlementModel.updateMany(
    { purchaseId: params.purchaseId, status: { $in: ["PENDING", "ACTIVE"] } },
    { $set: { status: params.targetStatus, updatedAt: new Date() } }
  );

  if (res.modifiedCount > 0) {
    await recordBillingAudit({
      actorId: params.actorId,
      action: "billing.entitlement.revoked",
      entityType: "CommercialPurchase",
      entityId: params.purchaseId,
      nextState: {
        targetStatus: params.targetStatus,
        revokedCount: res.modifiedCount,
        reason: params.reason,
      },
    });
  }
  return res.modifiedCount;
}

export interface ListingQuotaEvaluation {
  enforced: boolean;
  allowed: boolean;
  accountType: CommercialAccountType;
  freeAllowance: number;
  paidEntitlementSlots: number;
  totalAllowedSlots: number;
  activeListingsUsed: number;
  pendingListingsUsed: number;
  draftListingsCount: number;
  consumedEffectiveSlots: number;
  remainingSlots: number;
  reason: string | null;
}

/**
 * Phase 09 & 10 — Listing Quota Evaluator:
 * - Strictly INACTIVE (`enforced: false, allowed: true`) while monetization flags are locked
 *   OR `freeListingPolicy.enforcementEnabled === false`, so existing marketplace posting has
 *   ZERO new paywall!
 * - When enabled, accurately calculates free policy + verified non-expired paid entitlements
 *   minus active/pending listings (drafts do not consume active publication slots).
 */
export async function evaluateListingQuota(params: {
  userId: string;
  organizationId?: string | null;
  accountType: CommercialAccountType;
  categorySlug?: string | null;
  isDraftOnly?: boolean;
  forceEvaluateForTests?: boolean;
}): Promise<ListingQuotaEvaluation> {
  const monetizationEnabled =
    params.forceEvaluateForTests ||
    (await isMonetizationFeatureEnabled("subscriptions_management"));

  if (!monetizationEnabled) {
    return {
      enforced: false,
      allowed: true,
      accountType: params.accountType,
      freeAllowance: 0,
      paidEntitlementSlots: 0,
      totalAllowedSlots: Number.MAX_SAFE_INTEGER,
      activeListingsUsed: 0,
      pendingListingsUsed: 0,
      draftListingsCount: 0,
      consumedEffectiveSlots: 0,
      remainingSlots: Number.MAX_SAFE_INTEGER,
      reason: "Monetization quota enforcement is inactive while subscriptions remain locked.",
    };
  }

  await connectToMongoDB();
  const config = await getDefaultAccountingConfig();
  const policy = config.freeListingPolicy;

  const ownerFilter = params.organizationId
    ? { organizationId: params.organizationId, deletedAt: null }
    : { ownerId: params.userId, organizationId: null, deletedAt: null };

  const now = new Date();

  const [activeListingsUsed, pendingListingsUsed, draftListingsCount, paidEntitlements] =
    await Promise.all([
      prisma.property.count({
        where: { ...ownerFilter, status: "ACTIVE" },
      }),
      prisma.property.count({
        where: { ...ownerFilter, status: "PENDING_MODERATION" },
      }),
      prisma.property.count({
        where: { ...ownerFilter, status: "DRAFT" },
      }),
      CommercialEntitlementModel.find({
        ...(params.organizationId
          ? { organizationId: params.organizationId }
          : { ownerUserId: params.userId, organizationId: null }),
        capabilityType: { $in: ["ACTIVE_LISTING_SLOTS", "ADD_ON_SLOTS"] },
        status: "ACTIVE",
        validFrom: { $lte: now },
        $or: [{ validUntil: null }, { validUntil: { $gt: now } }],
      }).lean(),
    ]);

  const paidEntitlementSlots = paidEntitlements.reduce(
    (sum, e) => sum + Math.max(0, e.totalUnits),
    0
  );

  // If neither free-policy enforcement nor paid slots enforcement is active, stay non-blocking
  if (!policy.enforcementEnabled && !params.forceEvaluateForTests) {
    return {
      enforced: false,
      allowed: true,
      accountType: params.accountType,
      freeAllowance: 0,
      paidEntitlementSlots,
      totalAllowedSlots: paidEntitlementSlots,
      activeListingsUsed,
      pendingListingsUsed,
      draftListingsCount,
      consumedEffectiveSlots: activeListingsUsed,
      remainingSlots: Number.MAX_SAFE_INTEGER,
      reason: "Commercial listing quota enforcement is disabled in accounting policy.",
    };
  }

  const categoryEligibleForFree =
    policy.eligibleCategories.length === 0 ||
    !params.categorySlug ||
    policy.eligibleCategories.includes(params.categorySlug);

  const freeAllowance = categoryEligibleForFree
    ? (policy.allowanceByAccountType?.[params.accountType] ?? 0)
    : 0;

  const totalAllowedSlots = freeAllowance + paidEntitlementSlots;
  const consumedEffectiveSlots =
    activeListingsUsed + (policy.pendingCountsTowardQuota ? pendingListingsUsed : 0);
  const remainingSlots = Math.max(0, totalAllowedSlots - consumedEffectiveSlots);

  // Draft-only saves do not consume active listing publication quota
  if (params.isDraftOnly) {
    return {
      enforced: true,
      allowed: true,
      accountType: params.accountType,
      freeAllowance,
      paidEntitlementSlots,
      totalAllowedSlots,
      activeListingsUsed,
      pendingListingsUsed,
      draftListingsCount,
      consumedEffectiveSlots,
      remainingSlots,
      reason: null,
    };
  }

  const allowed = consumedEffectiveSlots < totalAllowedSlots;
  return {
    enforced: true,
    allowed,
    accountType: params.accountType,
    freeAllowance,
    paidEntitlementSlots,
    totalAllowedSlots,
    activeListingsUsed,
    pendingListingsUsed,
    draftListingsCount,
    consumedEffectiveSlots,
    remainingSlots,
    reason: allowed
      ? null
      : `Listing quota exceeded (${consumedEffectiveSlots}/${totalAllowedSlots} active/pending slots used). Upgrade or purchase additional approved listing capacity.`,
  };
}

/**
 * Phase 10 — Atomic, Idempotent, Concurrent-Safe Entitlement Slot Consumption.
 * - Never counts the same propertyId twice.
 * - Never deducts twice for a retried idempotencyKey.
 * - Supports `releaseEntitlementConsumption` if downstream listing write fails!
 */
export async function consumeEntitlementUnitAtomically(params: {
  ownerUserId: string;
  organizationId?: string | null;
  capabilityType: "ACTIVE_LISTING_SLOTS" | "ADD_ON_SLOTS" | "FEATURED_LISTING_CREDITS";
  resourceType: "PROPERTY" | "PROJECT" | "PROMOTION";
  resourceId: string;
  idempotencyKey: string;
  units?: number;
}): Promise<{ entitlementId: string; alreadyConsumed: boolean; remainingUnits: number }> {
  await connectToMongoDB();
  const units = params.units ?? 1;
  if (!Number.isInteger(units) || units < 1) {
    throw new BillingValidationError("units to consume must be a positive integer.");
  }

  const scopeFilter = params.organizationId
    ? { organizationId: params.organizationId }
    : { ownerUserId: params.ownerUserId, organizationId: null };

  // 1. Check duplicate resourceId or retried idempotencyKey across all entitlements in scope
  const existing = await CommercialEntitlementModel.findOne({
    ...scopeFilter,
    capabilityType: params.capabilityType,
    $or: [
      { "consumedResources.idempotencyKey": params.idempotencyKey },
      {
        consumedResources: {
          $elemMatch: {
            resourceType: params.resourceType,
            resourceId: params.resourceId,
          },
        },
      },
    ],
  }).lean();

  if (existing) {
    return {
      entitlementId: existing.id,
      alreadyConsumed: true,
      remainingUnits: Math.max(0, existing.totalUnits - existing.consumedUnits),
    };
  }

  const now = new Date();
  const candidates = await CommercialEntitlementModel.find({
    ...scopeFilter,
    capabilityType: params.capabilityType,
    status: "ACTIVE",
    validFrom: { $lte: now },
    $or: [{ validUntil: null }, { validUntil: { $gt: now } }],
  })
    .sort({ validUntil: 1, createdAt: 1 })
    .lean();

  for (const candidate of candidates) {
    if (candidate.totalUnits - candidate.consumedUnits < units) continue;

    // Atomic conditional increment guarding against concurrent over-consumption!
    const updated = await CommercialEntitlementModel.findOneAndUpdate(
      {
        _id: candidate.id,
        status: "ACTIVE",
        $expr: {
          $lte: [{ $add: ["$consumedUnits", units] }, "$totalUnits"],
        },
        "consumedResources.idempotencyKey": { $ne: params.idempotencyKey },
        "consumedResources.resourceId": { $ne: params.resourceId },
      },
      {
        $inc: { consumedUnits: units },
        $push: {
          consumedResources: {
            resourceType: params.resourceType,
            resourceId: params.resourceId,
            idempotencyKey: params.idempotencyKey,
            units,
            consumedAt: now,
          },
        },
        $set: { updatedAt: now },
      },
      { new: true }
    ).lean();

    if (updated) {
      if (updated.consumedUnits >= updated.totalUnits) {
        await CommercialEntitlementModel.updateOne(
          { _id: updated.id, status: "ACTIVE" },
          { $set: { status: "CONSUMED", updatedAt: new Date() } }
        );
      }
      return {
        entitlementId: updated.id,
        alreadyConsumed: false,
        remainingUnits: Math.max(0, updated.totalUnits - updated.consumedUnits),
      };
    }
  }

  throw new BillingQuotaExceededError(
    `Insufficient active ${params.capabilityType} entitlement balance for this account.`,
    { capabilityType: params.capabilityType, requestedUnits: units }
  );
}

/**
 * Releases a previously consumed entitlement slot cleanly if a downstream listing write fails.
 */
export async function releaseEntitlementConsumption(params: {
  entitlementId: string;
  idempotencyKey: string;
  units?: number;
}): Promise<boolean> {
  await connectToMongoDB();
  const units = params.units ?? 1;
  const res = await CommercialEntitlementModel.updateOne(
    {
      _id: params.entitlementId,
      "consumedResources.idempotencyKey": params.idempotencyKey,
    },
    {
      $inc: { consumedUnits: -units },
      $pull: { consumedResources: { idempotencyKey: params.idempotencyKey } },
      $set: { status: "ACTIVE", updatedAt: new Date() },
    }
  );
  return res.modifiedCount > 0;
}

/**
 * Phase 13 — Activate Featured Property / Project Promotion
 * - Strictly requires published property (never bypasses moderation!).
 * - Verifies purchaser ownership or organization authorization.
 * - Prevents duplicate active overlapping promotion of the same type.
 * - Consumes verified `FEATURED_LISTING_CREDITS` entitlement atomically.
 */
export async function activateFeaturedPromotion(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<FeaturedPromotionDoc> {
  await assertMonetizationFeatureEnabled("payments_and_checkout", "Featured Promotions");
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await connectToMongoDB();

  const input = activatePromotionSchema.parse(rawInput);

  // Verify entitlement ownership and active state
  const entitlement = await CommercialEntitlementModel.findById(
    input.entitlementId
  ).lean();
  if (!entitlement) {
    throw new BillingNotFoundError("Entitlement not found.");
  }

  const isSuperAdmin = actor.roles.includes("SUPER_ADMIN");
  if (entitlement.organizationId) {
    const belongs = actor.organizations.some(
      (o) => o.organizationId === entitlement.organizationId && o.isActive
    );
    if (!isSuperAdmin && !belongs) {
      throw new AuthorizationError(
        "Cannot use another organization's promotional entitlement.",
        403,
        "FORBIDDEN"
      );
    }
  } else if (!isSuperAdmin && entitlement.ownerUserId !== actor.userId) {
    throw new AuthorizationError(
      "Cannot use another user's promotional entitlement.",
      403,
      "FORBIDDEN"
    );
  }

  if (entitlement.capabilityType !== "FEATURED_LISTING_CREDITS") {
    throw new BillingValidationError(
      "Selected entitlement does not provide featured promotion credits."
    );
  }
  const now = new Date();
  if (
    entitlement.status !== "ACTIVE" ||
    (entitlement.validUntil && entitlement.validUntil <= now) ||
    entitlement.consumedUnits >= entitlement.totalUnits
  ) {
    throw new BillingQuotaExceededError(
      "Featured promotion entitlement is expired or has no remaining credits."
    );
  }

  // Verify target property is PUBLISHED and owned by purchaser/org (NEVER promote unpublished properties!)
  if (input.propertyId) {
    const property = await prisma.property.findUnique({
      where: { id: input.propertyId },
      select: {
        id: true,
        status: true,
        deletedAt: true,
        ownerId: true,
        organizationId: true,
      },
    });
    if (!property || property.deletedAt) {
      throw new BillingNotFoundError("Target property not found.");
    }
    if (property.status !== "ACTIVE") {
      throw new BillingValidationError(
        `Cannot promote property in status "${property.status}". Only ACTIVE, moderation-approved properties are eligible.`,
        "UNPUBLISHED_PROPERTY_PROMOTION_BLOCKED"
      );
    }
    const ownsProp =
      isSuperAdmin ||
      property.ownerId === actor.userId ||
      (Boolean(property.organizationId) &&
        actor.organizations.some(
          (o) => o.organizationId === property.organizationId && o.isActive
        ));
    if (!ownsProp) {
      throw new AuthorizationError(
        "You may only promote properties belonging to your account or organization.",
        403,
        "FORBIDDEN"
      );
    }

    // Prevent duplicate active promotion of same type on the same property
    const overlapping = await FeaturedPromotionModel.findOne({
      propertyId: input.propertyId,
      promotionType: input.promotionType,
      approvalStatus: { $in: ["PENDING_REVIEW", "APPROVED"] },
      endsAt: { $gt: now },
    }).lean();
    if (overlapping) {
      throw new BillingConflictError(
        "This property already has an active or pending promotion of the same type.",
        "DUPLICATE_ACTIVE_PROMOTION"
      );
    }
  } else if (input.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: input.projectId },
      select: { id: true, isPublished: true, organizationId: true },
    });
    if (!project) {
      throw new BillingNotFoundError("Target project not found.");
    }
    if (!project.isPublished) {
      throw new BillingValidationError(
        "Only published projects are eligible for paid promotions.",
        "UNPUBLISHED_PROJECT_PROMOTION_BLOCKED"
      );
    }
    const ownsProject =
      isSuperAdmin ||
      (Boolean(project.organizationId) &&
        actor.organizations.some(
          (o) => o.organizationId === project.organizationId && o.isActive
        ));
    if (!ownsProject) {
      throw new AuthorizationError(
        "You may only promote projects belonging to your organization.",
        403,
        "FORBIDDEN"
      );
    }
  }

  const durationDays =
    typeof entitlement.metadata?.promotionDurationDays === "number" &&
    entitlement.metadata.promotionDurationDays > 0
      ? entitlement.metadata.promotionDurationDays
      : 14;

  const promoId = `promo_${randomUUID()}`;
  const consumeKey = `promo:${promoId}`;

  // Atomically consume 1 featured credit
  const updatedEntitlement = await CommercialEntitlementModel.findOneAndUpdate(
    {
      _id: entitlement.id,
      status: "ACTIVE",
      $expr: { $lt: ["$consumedUnits", "$totalUnits"] },
    },
    {
      $inc: { consumedUnits: 1 },
      $push: {
        consumedResources: {
          resourceType: "PROMOTION",
          resourceId: promoId,
          idempotencyKey: consumeKey,
          units: 1,
          consumedAt: now,
        },
      },
      $set: { updatedAt: now },
    },
    { new: true }
  ).lean();

  if (!updatedEntitlement) {
    throw new BillingQuotaExceededError("No featured credits remaining on this entitlement.");
  }

  const promoDoc: FeaturedPromotionDoc = {
    _id: promoId,
    id: promoId,
    propertyId: input.propertyId ?? null,
    projectId: input.projectId ?? null,
    purchaserUserId: actor.userId,
    organizationId: entitlement.organizationId,
    entitlementId: entitlement.id,
    promotionType: input.promotionType,
    targetCitySlug: input.targetCitySlug ?? null,
    targetCategorySlug: input.targetCategorySlug ?? null,
    startsAt: now,
    endsAt: new Date(now.getTime() + durationDays * 86_400_000),
    approvalStatus: "PENDING_REVIEW",
    sponsoredLabel: "Sponsored",
    approvedById: null,
    approvedAt: null,
    rejectionReason: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await FeaturedPromotionModel.create(promoDoc);
  } catch (err) {
    await releaseEntitlementConsumption({
      entitlementId: entitlement.id,
      idempotencyKey: consumeKey,
      units: 1,
    });
    throw err;
  }

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.promotion.activated",
    entityType: "FeaturedPromotion",
    entityId: promoId,
    nextState: {
      propertyId: promoDoc.propertyId,
      projectId: promoDoc.projectId,
      promotionType: promoDoc.promotionType,
      approvalStatus: promoDoc.approvalStatus,
      endsAt: promoDoc.endsAt.toISOString(),
    },
  });

  return promoDoc;
}

export async function reviewFeaturedPromotion(
  actor: AuthorizationActor,
  promotionId: string,
  decision: "APPROVED" | "REJECTED" | "PAUSED",
  reason: string
): Promise<FeaturedPromotionDoc> {
  await assertBillingAdminAccess(actor, "payments_and_checkout", "Featured Promotion Review");
  await connectToMongoDB();

  const existing = await FeaturedPromotionModel.findById(promotionId).lean();
  if (!existing) {
    throw new BillingNotFoundError("Featured promotion not found.");
  }

  const now = new Date();
  const updated = await FeaturedPromotionModel.findByIdAndUpdate(
    promotionId,
    {
      $set: {
        approvalStatus: decision,
        approvedById: decision === "APPROVED" ? actor.userId : existing.approvedById,
        approvedAt: decision === "APPROVED" ? now : existing.approvedAt,
        rejectionReason: decision === "REJECTED" ? reason : null,
        updatedAt: now,
      },
    },
    { new: true }
  ).lean();

  await recordBillingAudit({
    actorId: actor.userId,
    action: "billing.promotion.reviewed",
    entityType: "FeaturedPromotion",
    entityId: promotionId,
    previousState: { approvalStatus: existing.approvalStatus },
    nextState: { approvalStatus: decision, reason },
  });

  return updated as FeaturedPromotionDoc;
}

export interface SponsoredSearchCandidate {
  id: string;
  citySlug?: string | null;
  categorySlug?: string | null;
}

export interface RankedSearchItem<T extends SponsoredSearchCandidate> {
  item: T;
  isSponsoredPlacement: boolean;
  sponsoredLabel: string | null;
  promotionId: string | null;
  promotionType: PromotionType | null;
}

/**
 * Phase 14 — Controlled Sponsored Search Ranking Integration:
 * Pure deterministic ranker that:
 * 1. ONLY boosts items that ALREADY matched the user's genuine search filters (NEVER injects
 *    unrelated paid listings that fail filters!).
 * 2. Respects promotion expiration (`startsAt <= now < endsAt`) and `approvalStatus === "APPROVED"`.
 * 3. Respects city/category placement scope when configured.
 * 4. Caps sponsored slots at the top (e.g., max 2 per page) so organic ranking stays meaningful.
 * 5. Prevents duplicate results and clearly tags sponsored placements (`sponsoredLabel`).
 * 6. Remains completely bypassed when `enabled === false` (locked release!).
 */
export function applyControlledSponsoredRanking<T extends SponsoredSearchCandidate>(params: {
  organicItems: readonly T[];
  activePromotions: readonly Pick<
    FeaturedPromotionDoc,
    | "id"
    | "propertyId"
    | "promotionType"
    | "targetCitySlug"
    | "targetCategorySlug"
    | "startsAt"
    | "endsAt"
    | "approvalStatus"
    | "sponsoredLabel"
  >[];
  enabled: boolean;
  maxSponsoredTopSlots?: number;
  referenceDate?: Date;
}): RankedSearchItem<T>[] {
  if (!params.enabled || params.activePromotions.length === 0) {
    return params.organicItems.map((item) => ({
      item,
      isSponsoredPlacement: false,
      sponsoredLabel: null,
      promotionId: null,
      promotionType: null,
    }));
  }

  const now = params.referenceDate ?? new Date();
  const maxSlots = Math.max(0, Math.min(params.maxSponsoredTopSlots ?? 2, 5));

  const promoByPropertyId = new Map<
    string,
    (typeof params.activePromotions)[number]
  >();
  for (const promo of params.activePromotions) {
    if (!promo.propertyId) continue;
    if (promo.approvalStatus !== "APPROVED") continue;
    if (promo.startsAt > now || promo.endsAt <= now) continue;
    if (!promoByPropertyId.has(promo.propertyId)) {
      promoByPropertyId.set(promo.propertyId, promo);
    }
  }

  const sponsoredTop: RankedSearchItem<T>[] = [];
  const organicRest: RankedSearchItem<T>[] = [];
  const seenIds = new Set<string>();

  for (const item of params.organicItems) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);

    const promo = promoByPropertyId.get(item.id);
    const cityMatches =
      !promo?.targetCitySlug ||
      !item.citySlug ||
      promo.targetCitySlug.toLowerCase() === item.citySlug.toLowerCase();
    const categoryMatches =
      !promo?.targetCategorySlug ||
      !item.categorySlug ||
      promo.targetCategorySlug.toLowerCase() === item.categorySlug.toLowerCase();

    if (promo && cityMatches && categoryMatches && sponsoredTop.length < maxSlots) {
      sponsoredTop.push({
        item,
        isSponsoredPlacement: true,
        sponsoredLabel: promo.sponsoredLabel || "Sponsored",
        promotionId: promo.id,
        promotionType: promo.promotionType,
      });
    } else {
      organicRest.push({
        item,
        isSponsoredPlacement: false,
        sponsoredLabel: null,
        promotionId: null,
        promotionType: null,
      });
    }
  }

  return [...sponsoredTop, ...organicRest];
}

export function canActorManageOrganizationBilling(
  actor: AuthorizationActor,
  organizationId: string
): boolean {
  if (!actor.isAuthenticated || !actor.userId) return false;
  if (actor.roles.includes("SUPER_ADMIN")) return true;
  return hasPermission(actor, "organization:manage_billing", organizationId);
}

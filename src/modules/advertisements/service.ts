import { createHash, randomUUID } from "node:crypto";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  AdCampaignModel,
  AdSlotModel,
  AdTrackingEventModel,
  type AdCampaignDoc,
  type AdSlotDoc,
} from "@/models/Advertisement";
import {
  createAdCampaignSchema,
  createAdSlotSchema,
  recordAdEventSchema,
  reviewAdCampaignSchema,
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

/**
 * property25 — BE-09 Enterprise Advertisement Management Service
 * (Phases 36, 37, 38, 39, 40, 41, 45).
 *
 * Security & Privacy Guarantees:
 * - Strictly feature-locked behind `advertisement_management` (zero ads served while locked!).
 * - Zero raw HTML/JS/SVG ad creatives; HTTPS/relative URL validation prevents `javascript:` XSS.
 * - Contextual targeting ONLY (`cities`, `propertyCategories`, `listingPurposes`). Zero personal
 *   profiling, zero private user search history exposure, zero sensitive demographic targeting.
 * - Mandatory Sponsored disclosure label on every campaign and slot.
 * - Deduplicated impression & click tracking distinguishing `ELIGIBLE_IMPRESSION` vs
 *   `VIEWABLE_IMPRESSION` vs `CLICK`.
 */

export async function createAdSlot(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<AdSlotDoc> {
  await assertBillingAdminAccess(actor, "advertisement_management", "Advertisement Management");
  await connectToMongoDB();

  const input = createAdSlotSchema.parse(rawInput);
  const existing = await AdSlotModel.findOne({ slotCode: input.slotCode }).lean();
  if (existing) {
    throw new BillingConflictError(
      `Ad slot "${input.slotCode}" already exists.`,
      "AD_SLOT_EXISTS"
    );
  }

  const now = new Date();
  const id = `adslot_${randomUUID()}`;
  const doc: AdSlotDoc = {
    _id: id,
    id,
    slotCode: input.slotCode,
    name: input.name,
    pageType: input.pageType,
    placement: input.placement,
    adType: input.adType,
    widthPx: input.widthPx,
    heightPx: input.heightPx,
    allowedMediaTypes: input.allowedMediaTypes,
    priority: input.priority,
    maxConcurrentCampaigns: input.maxConcurrentCampaigns,
    sponsoredLabelText: input.sponsoredLabelText,
    publicationEligible: input.publicationEligible,
    status: "DRAFT",
    createdById: actor.userId,
    updatedById: actor.userId,
    createdAt: now,
    updatedAt: now,
  };

  await AdSlotModel.create(doc);

  await recordBillingAudit({
    actorId: actor.userId,
    action: "ads.slot.created",
    entityType: "AdSlot",
    entityId: id,
    nextState: { slotCode: doc.slotCode, pageType: doc.pageType, status: doc.status },
  });

  return doc;
}

export async function listAdSlots(
  actor: AuthorizationActor
): Promise<AdSlotDoc[]> {
  await assertBillingAdminAccess(actor, "advertisement_management", "Advertisement Management");
  await connectToMongoDB();
  const rows = await AdSlotModel.find({}).sort({ priority: 1, createdAt: -1 }).lean();
  return rows as AdSlotDoc[];
}

export async function createAdCampaignDraft(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<AdCampaignDoc> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await assertMonetizationFeatureEnabled("advertisement_management", "Advertisement Campaigns");
  await connectToMongoDB();

  const input = createAdCampaignSchema.parse(rawInput);
  const isSuperAdmin = actor.roles.includes("SUPER_ADMIN");

  if (input.organizationId) {
    const belongs = actor.organizations.some(
      (o) => o.organizationId === input.organizationId && o.isActive
    );
    if (!isSuperAdmin && !belongs) {
      throw new AuthorizationError(
        "Cannot create an advertisement campaign for another organization.",
        403,
        "FORBIDDEN"
      );
    }
    if (
      !isSuperAdmin &&
      !hasPermission(actor, "organization:manage_billing", input.organizationId)
    ) {
      throw new AuthorizationError(
        "Organization billing authorization is required to create ad campaigns.",
        403,
        "FORBIDDEN"
      );
    }
  } else if (!isSuperAdmin && !actor.roles.some((r) => ["BROKER", "AGENCY_ADMIN", "BUILDER", "OWNER"].includes(r))) {
    throw new AuthorizationError(
      "Your role is not authorized to submit advertisement campaigns.",
      403,
      "FORBIDDEN"
    );
  }

  const slot = await AdSlotModel.findOne({ slotCode: input.slotCode }).lean();
  if (!slot || slot.status === "ARCHIVED") {
    throw new BillingValidationError(
      `Invalid or archived ad slot "${input.slotCode}".`,
      "INVALID_AD_SLOT"
    );
  }

  const now = new Date();
  const id = `adcamp_${randomUUID()}`;
  const doc: AdCampaignDoc = {
    _id: id,
    id,
    advertiserUserId: actor.userId,
    organizationId: input.organizationId ?? null,
    campaignName: input.campaignName,
    slotId: slot.id,
    slotCode: slot.slotCode,
    adType: slot.adType,
    creativeAssetId: input.creativeAssetId ?? null,
    creativeImageUrl: input.creativeImageUrl,
    creativeHeadline: input.creativeHeadline,
    creativeAltText: input.creativeAltText,
    destinationUrl: input.destinationUrl,
    startsAt: new Date(input.startsAt),
    endsAt: new Date(input.endsAt),
    budgetPaise: input.budgetPaise ?? null,
    currency: "INR",
    pricingModel: input.pricingModel,
    approvalStatus: "DRAFT", // NEVER auto-approve or auto-activate campaigns!
    campaignStatus: "DRAFT",
    targeting: {
      cities: input.targeting.cities.map((c) => c.toLowerCase()),
      propertyCategories: input.targeting.propertyCategories.map((c) => c.toLowerCase()),
      listingPurposes: input.targeting.listingPurposes.map((p) => p.toUpperCase()),
    },
    sponsoredLabel: input.sponsoredLabel || slot.sponsoredLabelText || "Sponsored",
    rejectionReason: null,
    reviewedById: null,
    reviewedAt: null,
    metrics: {
      eligibleImpressions: 0,
      recordedImpressions: 0,
      clicks: 0,
    },
    createdAt: now,
    updatedAt: now,
  };

  await AdCampaignModel.create(doc);

  await recordBillingAudit({
    actorId: actor.userId,
    action: "ads.campaign.created",
    entityType: "AdCampaign",
    entityId: id,
    nextState: {
      campaignName: doc.campaignName,
      slotCode: doc.slotCode,
      approvalStatus: doc.approvalStatus,
      campaignStatus: doc.campaignStatus,
    },
  });

  return doc;
}

export async function reviewOrUpdateAdCampaign(
  actor: AuthorizationActor,
  campaignId: string,
  rawInput: unknown
): Promise<AdCampaignDoc> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await assertMonetizationFeatureEnabled("advertisement_management", "Advertisement Review");
  await connectToMongoDB();

  const input = reviewAdCampaignSchema.parse(rawInput);
  const campaign = await AdCampaignModel.findById(campaignId).lean();
  if (!campaign) {
    throw new BillingNotFoundError("Advertisement campaign not found.");
  }

  const isSuperAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    hasPermission(actor, "admin:manage_system_settings");

  if (input.action === "SUBMIT_FOR_REVIEW") {
    assertCampaignOwnership(actor, campaign as AdCampaignDoc);
    const updated = (await AdCampaignModel.findByIdAndUpdate(
      campaignId,
      {
        $set: {
          approvalStatus: "PENDING_REVIEW",
          updatedAt: new Date(),
        },
      },
      { new: true }
    ).lean()) as AdCampaignDoc;
    await recordBillingAudit({
      actorId: actor.userId,
      action: "ads.campaign.reviewed",
      entityType: "AdCampaign",
      entityId: campaignId,
      nextState: { action: input.action, reason: input.reason },
    });
    return updated;
  }

  // Only authorized Super Admin can approve, reject, pause, or archive in review queue
  if (!isSuperAdmin) {
    throw new AuthorizationError(
      "Only authorized Super Admin reviewers may approve, reject, pause, or archive ad campaigns.",
      403,
      "FORBIDDEN"
    );
  }

  const now = new Date();
  const patch: Record<string, unknown> = {
    reviewedById: actor.userId,
    reviewedAt: now,
    updatedAt: now,
  };

  if (input.action === "APPROVE_FOR_FUTURE_ACTIVATION") {
    if (campaign.endsAt <= now) {
      throw new BillingValidationError(
        "Cannot approve an advertisement campaign whose schedule end date has already passed."
      );
    }
    patch.approvalStatus = "APPROVED_FOR_FUTURE_ACTIVATION";
    patch.campaignStatus = campaign.startsAt <= now ? "ACTIVE" : "SCHEDULED";
    patch.rejectionReason = null;
  } else if (input.action === "REJECT") {
    patch.approvalStatus = "REJECTED";
    patch.campaignStatus = "DRAFT";
    patch.rejectionReason = input.reason;
  } else if (input.action === "PAUSE") {
    patch.campaignStatus = "PAUSED";
  } else if (input.action === "ARCHIVE") {
    patch.campaignStatus = "ARCHIVED";
  }

  const updated = (await AdCampaignModel.findByIdAndUpdate(
    campaignId,
    { $set: patch },
    { new: true }
  ).lean()) as AdCampaignDoc;

  await recordBillingAudit({
    actorId: actor.userId,
    action:
      input.action === "PAUSE"
        ? "ads.campaign.paused"
        : input.action === "ARCHIVE"
          ? "ads.campaign.archived"
          : "ads.campaign.reviewed",
    entityType: "AdCampaign",
    entityId: campaignId,
    previousState: {
      approvalStatus: campaign.approvalStatus,
      campaignStatus: campaign.campaignStatus,
    },
    nextState: { ...patch, reason: input.reason },
  });

  return updated;
}

export async function listAdCampaignsForActor(
  actor: AuthorizationActor,
  options?: { organizationId?: string | null; status?: string }
): Promise<AdCampaignDoc[]> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  await assertMonetizationFeatureEnabled("advertisement_management", "Advertisement Campaigns");
  await connectToMongoDB();

  const isSuperAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    hasPermission(actor, "admin:manage_system_settings");

  const filter: Record<string, unknown> = {};
  if (options?.status && options.status !== "ALL") {
    filter.campaignStatus = options.status;
  }

  if (!isSuperAdmin) {
    if (options?.organizationId) {
      const belongs = actor.organizations.some(
        (o) => o.organizationId === options.organizationId && o.isActive
      );
      if (!belongs) {
        throw new AuthorizationError(
          "Cross-organization advertisement access is forbidden.",
          403,
          "FORBIDDEN"
        );
      }
      filter.organizationId = options.organizationId;
    } else {
      filter.advertiserUserId = actor.userId;
      filter.organizationId = null;
    }
  } else if (options?.organizationId) {
    filter.organizationId = options.organizationId;
  }

  const rows = await AdCampaignModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return rows as AdCampaignDoc[];
}

/**
 * Phase 39 & 40 — Eligible Contextual Ad Placement Resolver:
 * - Strictly blocked when `advertisement_management` is locked!
 * - Returns ONLY `APPROVED_FOR_FUTURE_ACTIVATION` + `ACTIVE`/`SCHEDULED` campaigns within
 *   `[startsAt, endsAt)` matching contextual city/category/purpose filters.
 * - Excludes PAUSED, EXPIRED, REJECTED, DRAFT, and ARCHIVED campaigns.
 */
export async function resolveEligibleAdsForSlot(params: {
  slotCode: string;
  city?: string | null;
  category?: string | null;
  purpose?: string | null;
  referenceDate?: Date;
}): Promise<
  Array<{
    campaignId: string;
    slotCode: string;
    adType: string;
    creativeImageUrl: string;
    creativeHeadline: string;
    creativeAltText: string;
    destinationUrl: string;
    sponsoredLabel: string;
  }>
> {
  await assertMonetizationFeatureEnabled("advertisement_management", "Advertisement Delivery");
  await connectToMongoDB();

  const now = params.referenceDate ?? new Date();
  const slot = await AdSlotModel.findOne({
    slotCode: params.slotCode,
    status: { $in: ["ACTIVE", "DRAFT"] },
  }).lean();
  if (!slot) return [];

  const campaigns = await AdCampaignModel.find({
    slotCode: params.slotCode,
    approvalStatus: "APPROVED_FOR_FUTURE_ACTIVATION",
    campaignStatus: { $in: ["ACTIVE", "SCHEDULED"] },
    startsAt: { $lte: now },
    endsAt: { $gt: now },
  })
    .sort({ createdAt: 1 })
    .limit(slot.maxConcurrentCampaigns * 2)
    .lean();

  const reqCity = params.city?.trim().toLowerCase() || null;
  const reqCat = params.category?.trim().toLowerCase() || null;
  const reqPurpose = params.purpose?.trim().toUpperCase() || null;

  const matched = campaigns.filter((c) => {
    const cityOk =
      !c.targeting?.cities?.length ||
      (reqCity !== null && c.targeting.cities.includes(reqCity));
    const catOk =
      !c.targeting?.propertyCategories?.length ||
      (reqCat !== null && c.targeting.propertyCategories.includes(reqCat));
    const purposeOk =
      !c.targeting?.listingPurposes?.length ||
      (reqPurpose !== null && c.targeting.listingPurposes.includes(reqPurpose));
    return cityOk && catOk && purposeOk;
  });

  return matched.slice(0, slot.maxConcurrentCampaigns).map((c) => ({
    campaignId: c.id,
    slotCode: c.slotCode,
    adType: c.adType,
    creativeImageUrl: c.creativeImageUrl,
    creativeHeadline: c.creativeHeadline,
    creativeAltText: c.creativeAltText,
    destinationUrl: c.destinationUrl,
    sponsoredLabel: c.sponsoredLabel || slot.sponsoredLabelText || "Sponsored",
  }));
}

/**
 * Phase 41 — Deduplicated Ad Measurement Ingestion:
 * - Explicitly separates `ELIGIBLE_IMPRESSION` vs `VIEWABLE_IMPRESSION` vs `CLICK`.
 * - Deduplicates repeated rapid events from the same anonymous viewport token within
 *   a 5-minute time bucket via unique `dedupeKey` index!
 */
export async function recordAdTrackingEvent(
  rawInput: unknown,
  referenceDate: Date = new Date()
): Promise<{
  recorded: boolean;
  deduplicated: boolean;
  eventType: string;
}> {
  await assertMonetizationFeatureEnabled("advertisement_management", "Ad Event Tracking");
  await connectToMongoDB();

  const input = recordAdEventSchema.parse(rawInput);

  const campaign = await AdCampaignModel.findById(input.campaignId).lean();
  if (
    !campaign ||
    campaign.slotCode !== input.slotCode ||
    campaign.approvalStatus !== "APPROVED_FOR_FUTURE_ACTIVATION" ||
    campaign.campaignStatus === "PAUSED" ||
    campaign.campaignStatus === "ARCHIVED" ||
    campaign.endsAt <= referenceDate
  ) {
    throw new BillingValidationError(
      "Campaign is not active or eligible to record events.",
      "CAMPAIGN_NOT_ELIGIBLE"
    );
  }

  // 5-minute time bucket deduplication prevents impression inflation & bot noise
  const bucket = Math.floor(referenceDate.getTime() / (5 * 60 * 1000));
  const dedupeKey = createHash("sha256")
    .update(`${input.campaignId}:${input.slotCode}:${input.eventType}:${input.sessionTokenHash}:${bucket}`)
    .digest("hex");

  const id = `adevt_${randomUUID()}`;
  try {
    await AdTrackingEventModel.create({
      _id: id,
      id,
      campaignId: input.campaignId,
      slotCode: input.slotCode,
      eventType: input.eventType,
      dedupeKey,
      pageContext: input.pageContext ?? {},
      occurredAt: referenceDate,
    });
  } catch (err: unknown) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      return {
        recorded: false,
        deduplicated: true,
        eventType: input.eventType,
      };
    }
    throw err;
  }

  const metricField =
    input.eventType === "ELIGIBLE_IMPRESSION"
      ? "metrics.eligibleImpressions"
      : input.eventType === "VIEWABLE_IMPRESSION"
        ? "metrics.recordedImpressions"
        : "metrics.clicks";

  await AdCampaignModel.updateOne(
    { _id: campaign.id },
    { $inc: { [metricField]: 1 }, $set: { updatedAt: new Date() } }
  );

  return {
    recorded: true,
    deduplicated: false,
    eventType: input.eventType,
  };
}

function assertCampaignOwnership(
  actor: AuthorizationActor,
  campaign: Pick<AdCampaignDoc, "advertiserUserId" | "organizationId">
): void {
  if (actor.roles.includes("SUPER_ADMIN")) return;
  if (campaign.organizationId) {
    const belongs = actor.organizations.some(
      (o) => o.organizationId === campaign.organizationId && o.isActive
    );
    if (!belongs) {
      throw new AuthorizationError(
        "Cross-organization advertisement access is forbidden.",
        403,
        "FORBIDDEN"
      );
    }
    return;
  }
  if (campaign.advertiserUserId !== actor.userId) {
    throw new AuthorizationError(
      "You do not have access to this advertisement campaign.",
      403,
      "FORBIDDEN"
    );
  }
}

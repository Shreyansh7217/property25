import mongoose, { Schema, type Model } from "mongoose";

/**
 * property25 — BE-09 Enterprise Advertisement Management Models
 * (`ad_slots`, `ad_campaigns`, `ad_tracking_events`)
 *
 * Strictly enforces:
 * - Safe static image/asset creatives only (ZERO raw HTML/JS embeds).
 * - Transparent contextual targeting only (city, property category, listing purpose).
 *   ZERO personal profiling, user search history exposure, or sensitive attribute targeting.
 * - Mandatory Sponsored disclosure label.
 * - Explicit approval workflow before scheduled delivery.
 * - Deduplicated impression (eligible vs viewable) and click measurement.
 */

export const AD_PAGE_TYPES = [
  "HOMEPAGE",
  "SEARCH_RESULTS",
  "CITY_PAGE",
  "PROPERTY_DETAIL",
  "PROJECTS_HUB",
] as const;
export type AdPageType = (typeof AD_PAGE_TYPES)[number];

export const AD_PLACEMENTS = [
  "TOP_BANNER",
  "IN_FEED_CARD",
  "SIDEBAR_SPOTLIGHT",
  "CITY_HERO_SPONSOR",
] as const;
export type AdPlacement = (typeof AD_PLACEMENTS)[number];

export const AD_TYPES = [
  "SPONSORED_PROPERTY_CARD",
  "SPONSORED_PROJECT_PLACEMENT",
  "HOMEPAGE_ADVERTISEMENT",
  "CITY_PAGE_PLACEMENT",
  "SEARCH_PLACEMENT",
  "DISPLAY_BANNER",
] as const;
export type AdType = (typeof AD_TYPES)[number];

export const AD_ALLOWED_MEDIA_TYPES = [
  "IMAGE_WEBP",
  "IMAGE_JPEG",
  "IMAGE_PNG",
] as const;
export type AdAllowedMediaType = (typeof AD_ALLOWED_MEDIA_TYPES)[number];

export const AD_SLOT_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "ARCHIVED",
] as const;
export type AdSlotStatus = (typeof AD_SLOT_STATUSES)[number];

export const AD_PRICING_MODELS = [
  "FLAT_SPONSORSHIP",
  "FIXED_DURATION",
  "CUSTOM_APPROVED",
] as const;
export type AdPricingModel = (typeof AD_PRICING_MODELS)[number];

export const AD_APPROVAL_STATUSES = [
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED_FOR_FUTURE_ACTIVATION",
  "REJECTED",
] as const;
export type AdApprovalStatus = (typeof AD_APPROVAL_STATUSES)[number];

export const AD_CAMPAIGN_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
  "ARCHIVED",
] as const;
export type AdCampaignStatus = (typeof AD_CAMPAIGN_STATUSES)[number];

export const AD_TRACKING_EVENT_TYPES = [
  "ELIGIBLE_IMPRESSION",
  "VIEWABLE_IMPRESSION",
  "CLICK",
] as const;
export type AdTrackingEventType = (typeof AD_TRACKING_EVENT_TYPES)[number];

export interface AdContextualTargeting {
  cities: string[];
  propertyCategories: string[];
  listingPurposes: string[];
}

export interface AdSlotDoc {
  _id: string;
  id: string;
  slotCode: string;
  name: string;
  pageType: AdPageType;
  placement: AdPlacement;
  adType: AdType;
  widthPx: number;
  heightPx: number;
  allowedMediaTypes: AdAllowedMediaType[];
  priority: number;
  maxConcurrentCampaigns: number;
  sponsoredLabelText: string;
  publicationEligible: boolean;
  status: AdSlotStatus;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdCampaignDoc {
  _id: string;
  id: string;
  advertiserUserId: string;
  organizationId: string | null;
  campaignName: string;
  slotId: string;
  slotCode: string;
  adType: AdType;
  creativeAssetId: string | null;
  creativeImageUrl: string;
  creativeHeadline: string;
  creativeAltText: string;
  destinationUrl: string;
  startsAt: Date;
  endsAt: Date;
  budgetPaise: number | null;
  currency: string;
  pricingModel: AdPricingModel;
  approvalStatus: AdApprovalStatus;
  campaignStatus: AdCampaignStatus;
  targeting: AdContextualTargeting;
  sponsoredLabel: string;
  rejectionReason: string | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  metrics: {
    eligibleImpressions: number;
    recordedImpressions: number;
    clicks: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface AdTrackingEventDoc {
  _id: string;
  id: string;
  campaignId: string;
  slotCode: string;
  eventType: AdTrackingEventType;
  dedupeKey: string;
  pageContext: {
    city?: string | null;
    category?: string | null;
    purpose?: string | null;
  };
  occurredAt: Date;
}

const adSlotSchema = new Schema<AdSlotDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    slotCode: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    pageType: {
      type: String,
      enum: [...AD_PAGE_TYPES],
      required: true,
      index: true,
    },
    placement: {
      type: String,
      enum: [...AD_PLACEMENTS],
      required: true,
    },
    adType: {
      type: String,
      enum: [...AD_TYPES],
      required: true,
    },
    widthPx: { type: Number, required: true, min: 100, max: 2400 },
    heightPx: { type: Number, required: true, min: 50, max: 1600 },
    allowedMediaTypes: {
      type: [String],
      enum: [...AD_ALLOWED_MEDIA_TYPES],
      default: ["IMAGE_WEBP", "IMAGE_JPEG", "IMAGE_PNG"],
    },
    priority: { type: Number, default: 10, min: 1, max: 100 },
    maxConcurrentCampaigns: { type: Number, default: 3, min: 1, max: 20 },
    sponsoredLabelText: { type: String, default: "Sponsored" },
    publicationEligible: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [...AD_SLOT_STATUSES],
      default: "DRAFT",
      index: true,
    },
    createdById: { type: String, default: null },
    updatedById: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "ad_slots", versionKey: false, id: false }
);

const adCampaignSchema = new Schema<AdCampaignDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    advertiserUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    campaignName: { type: String, required: true },
    slotId: { type: String, required: true, index: true },
    slotCode: { type: String, required: true, index: true },
    adType: { type: String, enum: [...AD_TYPES], required: true },
    creativeAssetId: { type: String, default: null },
    creativeImageUrl: { type: String, required: true },
    creativeHeadline: { type: String, required: true },
    creativeAltText: { type: String, required: true },
    destinationUrl: { type: String, required: true },
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true, index: true },
    budgetPaise: { type: Number, default: null },
    currency: { type: String, default: "INR" },
    pricingModel: {
      type: String,
      enum: [...AD_PRICING_MODELS],
      default: "FIXED_DURATION",
    },
    approvalStatus: {
      type: String,
      enum: [...AD_APPROVAL_STATUSES],
      default: "DRAFT",
      index: true,
    },
    campaignStatus: {
      type: String,
      enum: [...AD_CAMPAIGN_STATUSES],
      default: "DRAFT",
      index: true,
    },
    targeting: {
      type: Schema.Types.Mixed,
      default: { cities: [], propertyCategories: [], listingPurposes: [] },
    },
    sponsoredLabel: { type: String, default: "Sponsored" },
    rejectionReason: { type: String, default: null },
    reviewedById: { type: String, default: null },
    reviewedAt: { type: Date, default: null },
    metrics: {
      type: Schema.Types.Mixed,
      default: { eligibleImpressions: 0, recordedImpressions: 0, clicks: 0 },
    },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "ad_campaigns", versionKey: false, id: false }
);

adCampaignSchema.index({
  slotCode: 1,
  approvalStatus: 1,
  campaignStatus: 1,
  startsAt: 1,
  endsAt: 1,
});

const adTrackingEventSchema = new Schema<AdTrackingEventDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    campaignId: { type: String, required: true, index: true },
    slotCode: { type: String, required: true, index: true },
    eventType: {
      type: String,
      enum: [...AD_TRACKING_EVENT_TYPES],
      required: true,
    },
    dedupeKey: { type: String, required: true, unique: true },
    pageContext: { type: Schema.Types.Mixed, default: {} },
    occurredAt: { type: Date, default: () => new Date(), index: true },
  },
  { collection: "ad_tracking_events", versionKey: false, id: false }
);

export const AdSlotModel: Model<AdSlotDoc> =
  (mongoose.models.AdSlot as Model<AdSlotDoc> | undefined) ??
  mongoose.model<AdSlotDoc>("AdSlot", adSlotSchema, "ad_slots");

export const AdCampaignModel: Model<AdCampaignDoc> =
  (mongoose.models.AdCampaign as Model<AdCampaignDoc> | undefined) ??
  mongoose.model<AdCampaignDoc>("AdCampaign", adCampaignSchema, "ad_campaigns");

export const AdTrackingEventModel: Model<AdTrackingEventDoc> =
  (mongoose.models.AdTrackingEvent as Model<AdTrackingEventDoc> | undefined) ??
  mongoose.model<AdTrackingEventDoc>(
    "AdTrackingEvent",
    adTrackingEventSchema,
    "ad_tracking_events"
  );

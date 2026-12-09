import { z } from "zod";
import {
  BILLING_INTERVALS,
  COMMERCIAL_ACCOUNT_TYPES,
  COMMERCIAL_BILLING_MODELS,
  PLAN_PUBLICATION_STATUSES,
  PROMOTION_TYPES,
  TAX_TREATMENTS,
} from "@/models/Monetization";
import {
  AD_ALLOWED_MEDIA_TYPES,
  AD_PAGE_TYPES,
  AD_PLACEMENTS,
  AD_PRICING_MODELS,
  AD_TYPES,
  AD_TRACKING_EVENT_TYPES,
} from "@/models/Advertisement";

export const INDIAN_GSTIN_REGEX =
  /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const INDIAN_SAC_CODE_REGEX = /^99[0-9]{2,4}$/;

export const planEntitlementSpecSchema = z
  .object({
    activeListingSlots: z.number().int().min(0).max(10_000).default(0),
    featuredListingCredits: z.number().int().min(0).max(5_000).default(0),
    promotionDurationDays: z.number().int().min(0).max(365).default(0),
    promotionType: z.enum(PROMOTION_TYPES).nullable().default(null),
    allowedCategories: z.array(z.string().trim().min(1).max(64)).max(20).default([]),
    allowedPurposes: z.array(z.string().trim().min(1).max(32)).max(10).default([]),
    featureCapabilityKeys: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
    pendingCountsTowardQuota: z.boolean().default(true),
    renewalPolicy: z
      .enum(["MANUAL_RENEWAL", "PROVIDER_MANDATE_REQUIRED", "NON_RENEWING"])
      .default("MANUAL_RENEWAL"),
  })
  .strict();

export const createCommercialPlanSchema = z
  .object({
    internalCode: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .regex(/^[A-Z0-9_-]+$/, "Internal code must use uppercase letters, numbers, underscores, or hyphens."),
    publicName: z.string().trim().min(3).max(120),
    description: z.string().trim().max(1200).default(""),
    eligibleAccountTypes: z.array(z.enum(COMMERCIAL_ACCOUNT_TYPES)).min(1),
    billingModel: z.enum(COMMERCIAL_BILLING_MODELS),
    currency: z.enum(["INR"]).default("INR"),
    baseAmountPaise: z.number().int().min(0).max(1_000_000_000),
    taxTreatment: z.enum(TAX_TREATMENTS).default("UNCONFIGURED_DRAFT"),
    sacCode: z
      .string()
      .trim()
      .regex(INDIAN_SAC_CODE_REGEX, "SAC code must be a valid 4-to-6 digit Chapter 99 code.")
      .nullable()
      .optional(),
    gstRateBps: z.number().int().min(0).max(2800).nullable().optional(),
    billingInterval: z.enum(BILLING_INTERVALS).default("ONE_TIME"),
    durationDays: z.number().int().min(1).max(1825),
    entitlementSpec: planEntitlementSpecSchema,
    effectiveFrom: z.string().datetime().optional(),
    effectiveUntil: z.string().datetime().nullable().optional(),
    displayOrder: z.number().int().min(0).max(10000).default(100),
    isTestFixture: z.boolean().default(false),
    changeReason: z.string().trim().min(3).max(300).default("Initial draft plan creation"),
  })
  .strict();

export const createPlanVersionSchema = z
  .object({
    baseAmountPaise: z.number().int().min(0).max(1_000_000_000),
    taxTreatment: z.enum(TAX_TREATMENTS).default("UNCONFIGURED_DRAFT"),
    sacCode: z
      .string()
      .trim()
      .regex(INDIAN_SAC_CODE_REGEX, "SAC code must be a valid Chapter 99 code.")
      .nullable()
      .optional(),
    gstRateBps: z.number().int().min(0).max(2800).nullable().optional(),
    billingInterval: z.enum(BILLING_INTERVALS),
    durationDays: z.number().int().min(1).max(1825),
    entitlementSpec: planEntitlementSpecSchema,
    effectiveFrom: z.string().datetime().optional(),
    effectiveUntil: z.string().datetime().nullable().optional(),
    changeReason: z.string().trim().min(5).max(400),
  })
  .strict();

export const updatePlanMetadataSchema = z
  .object({
    publicName: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().max(1200).optional(),
    eligibleAccountTypes: z.array(z.enum(COMMERCIAL_ACCOUNT_TYPES)).min(1).optional(),
    publicationStatus: z.enum(PLAN_PUBLICATION_STATUSES).optional(),
    displayOrder: z.number().int().min(0).max(10000).optional(),
    reason: z.string().trim().min(5).max(400),
  })
  .strict();

export const initiateCheckoutSchema = z
  .object({
    planCode: z.string().trim().min(3).max(64),
    quantity: z.number().int().min(1).max(50).default(1),
    organizationId: z.string().trim().min(4).max(80).nullable().optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(120)
      .regex(/^[A-Za-z0-9:_-]+$/, "Invalid idempotency key characters."),
    buyerBillingStateCode: z
      .string()
      .trim()
      .regex(/^[0-3][0-9]$/, "State code must be a valid 2-digit Indian GST state code.")
      .nullable()
      .optional(),
    buyerGstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(INDIAN_GSTIN_REGEX, "Invalid 15-character Indian GSTIN format.")
      .nullable()
      .optional(),
    buyerBillingAddress: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

export const verifyCheckoutPaymentSchema = z
  .object({
    purchaseId: z.string().trim().min(4).max(80),
    razorpayOrderId: z.string().trim().min(6).max(120),
    razorpayPaymentId: z.string().trim().min(6).max(120),
    razorpaySignature: z.string().trim().min(32).max(256),
  })
  .strict();

export const cancelSubscriptionSchema = z
  .object({
    reason: z.string().trim().min(5).max(400),
    immediate: z.boolean().default(false),
  })
  .strict();

export const adminSubscriptionAdjustSchema = z
  .object({
    action: z.enum(["EXPIRE", "CANCEL", "MARK_PAST_DUE"]),
    reason: z.string().trim().min(8).max(400),
  })
  .strict();

export const refundRequestSchema = z
  .object({
    purchaseId: z.string().trim().min(4).max(80),
    amountPaise: z.number().int().min(1).max(1_000_000_000).optional(),
    reason: z.string().trim().min(8).max(500),
    eligibilityNotes: z.string().trim().max(500).optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(120)
      .regex(/^[A-Za-z0-9:_-]+$/),
  })
  .strict();

export const refundDecisionSchema = z
  .object({
    refundId: z.string().trim().min(4).max(80),
    decision: z.enum(["APPROVE_AND_SUBMIT", "REJECT"]),
    notes: z.string().trim().min(5).max(400),
  })
  .strict();

export const activatePromotionSchema = z
  .object({
    propertyId: z.string().trim().min(4).max(80).nullable().optional(),
    projectId: z.string().trim().min(4).max(80).nullable().optional(),
    entitlementId: z.string().trim().min(4).max(80),
    promotionType: z.enum(PROMOTION_TYPES),
    targetCitySlug: z.string().trim().min(2).max(80).nullable().optional(),
    targetCategorySlug: z.string().trim().min(2).max(80).nullable().optional(),
    organizationId: z.string().trim().min(4).max(80).nullable().optional(),
  })
  .strict()
  .refine((val) => Boolean(val.propertyId) !== Boolean(val.projectId), {
    message: "Specify either propertyId or projectId (not both).",
  });

export const updateAccountingConfigSchema = z
  .object({
    legalSellerName: z.string().trim().min(2).max(180).nullable().optional(),
    tradeName: z.string().trim().min(2).max(120).default("PROPERTY25"),
    billingAddressLine1: z.string().trim().max(240).nullable().optional(),
    billingAddressLine2: z.string().trim().max(240).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    stateCode: z
      .string()
      .trim()
      .regex(/^[0-3][0-9]$/)
      .nullable()
      .optional(),
    stateName: z.string().trim().max(80).nullable().optional(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/)
      .nullable()
      .optional(),
    gstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(INDIAN_GSTIN_REGEX, "Invalid 15-character Indian GSTIN.")
      .nullable()
      .optional(),
    gstRegistrationStatus: z
      .enum(["UNREGISTERED_OR_PENDING", "REGISTERED_VERIFIED"])
      .default("UNREGISTERED_OR_PENDING"),
    invoicePrefix: z
      .string()
      .trim()
      .min(2)
      .max(10)
      .regex(/^[A-Z0-9-]+$/)
      .default("LSF"),
    creditNotePrefix: z
      .string()
      .trim()
      .min(2)
      .max(12)
      .regex(/^[A-Z0-9-]+$/)
      .default("LSF-CN"),
    defaultTaxTreatment: z.enum(TAX_TREATMENTS).default("UNCONFIGURED_DRAFT"),
    defaultSacCode: z
      .string()
      .trim()
      .regex(INDIAN_SAC_CODE_REGEX)
      .nullable()
      .optional(),
    defaultGstRateBps: z.number().int().min(0).max(2800).nullable().optional(),
    eInvoicingApplicable: z.boolean().default(false),
    billingSupportEmail: z.string().trim().email().nullable().optional(),
    refundPolicyUrl: z.string().trim().url().nullable().optional(),
    gracePeriodDays: z.number().int().min(0).max(30).nullable().optional(),
    freeListingPolicy: z
      .object({
        enforcementEnabled: z.boolean().default(false),
        allowanceByAccountType: z
          .record(z.enum(COMMERCIAL_ACCOUNT_TYPES), z.number().int().min(0).max(5000))
          .default({}),
        eligibleCategories: z.array(z.string().trim().min(1).max(64)).max(20).default([]),
        listingDurationDays: z.number().int().min(1).max(365).nullable().default(null),
        pendingCountsTowardQuota: z.boolean().default(true),
        renewalRule: z.enum(["MANUAL_ONLY", "ADMIN_REVIEWED"]).default("MANUAL_ONLY"),
      })
      .strict()
      .optional(),
    reason: z.string().trim().min(5).max(400),
  })
  .strict();

function isSafeDestinationUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/[<>"'`]/.test(trimmed)) return false;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeCreativeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/[<>"'`]/.test(trimmed)) return false;
  if (/\.svg(\?|$)/i.test(trimmed)) return false; // Block SVG scripts in ad creatives
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const createAdSlotSchema = z
  .object({
    slotCode: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .regex(/^[A-Z0-9_-]+$/),
    name: z.string().trim().min(3).max(120),
    pageType: z.enum(AD_PAGE_TYPES),
    placement: z.enum(AD_PLACEMENTS),
    adType: z.enum(AD_TYPES),
    widthPx: z.number().int().min(100).max(2400),
    heightPx: z.number().int().min(50).max(1600),
    allowedMediaTypes: z
      .array(z.enum(AD_ALLOWED_MEDIA_TYPES))
      .min(1)
      .default(["IMAGE_WEBP", "IMAGE_JPEG", "IMAGE_PNG"]),
    priority: z.number().int().min(1).max(100).default(10),
    maxConcurrentCampaigns: z.number().int().min(1).max(20).default(3),
    sponsoredLabelText: z.string().trim().min(2).max(32).default("Sponsored"),
    publicationEligible: z.boolean().default(false),
  })
  .strict();

export const createAdCampaignSchema = z
  .object({
    organizationId: z.string().trim().min(4).max(80).nullable().optional(),
    campaignName: z.string().trim().min(3).max(140),
    slotCode: z.string().trim().min(3).max(64),
    creativeAssetId: z.string().trim().max(80).nullable().optional(),
    creativeImageUrl: z
      .string()
      .trim()
      .min(2)
      .max(500)
      .refine(isSafeCreativeImageUrl, "Creative image URL must be an HTTPS or relative non-SVG image path."),
    creativeHeadline: z
      .string()
      .trim()
      .min(3)
      .max(120)
      .refine((v) => !/[<>]/.test(v), "HTML tags are forbidden in ad headlines."),
    creativeAltText: z
      .string()
      .trim()
      .min(3)
      .max(180)
      .refine((v) => !/[<>]/.test(v), "HTML tags are forbidden in ad alt text."),
    destinationUrl: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .refine(
        isSafeDestinationUrl,
        "Destination URL must be a valid HTTPS URL or safe internal path without scripts."
      ),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    budgetPaise: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
    pricingModel: z.enum(AD_PRICING_MODELS).default("FIXED_DURATION"),
    sponsoredLabel: z.string().trim().min(2).max(32).default("Sponsored"),
    targeting: z
      .object({
        cities: z.array(z.string().trim().min(2).max(80)).max(25).default([]),
        propertyCategories: z.array(z.string().trim().min(2).max(64)).max(10).default([]),
        listingPurposes: z.array(z.string().trim().min(2).max(32)).max(6).default([]),
      })
      .strict()
      .default({ cities: [], propertyCategories: [], listingPurposes: [] }),
  })
  .strict()
  .refine((v) => new Date(v.endsAt).getTime() > new Date(v.startsAt).getTime(), {
    message: "Campaign end date must be after start date.",
  });

export const reviewAdCampaignSchema = z
  .object({
    action: z.enum([
      "SUBMIT_FOR_REVIEW",
      "APPROVE_FOR_FUTURE_ACTIVATION",
      "REJECT",
      "PAUSE",
      "ARCHIVE",
    ]),
    reason: z.string().trim().min(5).max(400),
  })
  .strict();

export const recordAdEventSchema = z
  .object({
    campaignId: z.string().trim().min(4).max(80),
    slotCode: z.string().trim().min(3).max(64),
    eventType: z.enum(AD_TRACKING_EVENT_TYPES),
    sessionTokenHash: z
      .string()
      .trim()
      .min(8)
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/),
    pageContext: z
      .object({
        city: z.string().trim().max(80).nullable().optional(),
        category: z.string().trim().max(64).nullable().optional(),
        purpose: z.string().trim().max(32).nullable().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

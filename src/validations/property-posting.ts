import { z } from "zod";
import type { CmsSectionInput } from "@/validations/cms";
import { facingDirectionSchema } from "@/validations/property";
import { furnishingStatusSchema, possessionStatusSchema } from "@/validations/search";

// Legacy records use CUIDs; imported MongoDB taxonomy records also use UUIDs.
const recordId = (message = "Select a valid record.") =>
  z.string().refine((value) => z.string().cuid().safeParse(value).success || z.string().uuid().safeParse(value).success, message);

export const MEDIA_TYPE_VALUES = [
  "IMAGE",
  "FLOOR_PLAN",
  "VIDEO",
  "VIRTUAL_TOUR",
  "BROCHURE",
  "SITE_PLAN",
] as const;

export const PRICE_FREQUENCY_VALUES = ["ONE_TIME", "MONTHLY", "YEARLY"] as const;

export const CONTACT_PREFERENCE_VALUES = [
  "PLATFORM_ENQUIRY",
  "BUSINESS_PHONE",
  "CALLBACK_ONLY",
] as const;

export const OWNER_STATUS_ACTION_VALUES = [
  "SUBMIT",
  "RESUBMIT",
  "PAUSE",
  "RESUME",
  "MARK_SOLD",
  "MARK_RENTED",
  "REOPEN_DRAFT",
  "ARCHIVE",
] as const;

export const propertyMediaInputSchema = z
  .object({
    id: recordId().optional(),
    assetId: recordId().optional().nullable(),
    url: z
      .string()
      .trim()
      .min(1, "Media URL is required.")
      .max(600)
      .refine(
        (value) =>
          ((value.startsWith("/api/media/file/") || value.startsWith("/api/property-assets/")) && !value.includes("..")) ||
          (value.startsWith("/images/") && !value.startsWith("//")) ||
          /^https:\/\//i.test(value),
        "Media URL must reference verified uploaded storage or an HTTPS URL."
      ),
    mediaType: z.enum(MEDIA_TYPE_VALUES).default("IMAGE"),
    mimeType: z.string().trim().max(120).optional().nullable(),
    sizeBytes: z.coerce.number().int().nonnegative().optional().nullable(),
    sortOrder: z.coerce.number().int().min(0).max(200).default(0),
    isPrimary: z.boolean().default(false),
    altText: z.string().trim().max(240).optional().nullable(),
    caption: z.string().trim().max(300).optional().nullable(),
    mediaCategory: z.string().trim().max(60).optional().nullable(),
    floorPlanTitle: z.string().trim().max(120).optional().nullable(),
    floorPlanAreaSqft: z.coerce.number().int().positive().max(1000000).optional().nullable(),
    width: z.coerce.number().int().positive().optional().nullable(),
    height: z.coerce.number().int().positive().optional().nullable(),
  })
  .strict();

export type PropertyMediaInputItem = z.infer<typeof propertyMediaInputSchema>;

const basePostingObjectSchema = z.object({
  id: recordId().optional(),
  expectedVersion: z.coerce.number().int().positive().optional(),
  mode: z.enum(["DRAFT", "SUBMIT"]).default("DRAFT"),
  listingPurposeCode: z.enum(["BUY", "RENT", "LEASE"]),
  categoryDefinitionId: recordId().optional().nullable(),
  propertyTypeDefinitionId: recordId("Select a valid property subtype."),
  cityId: recordId("Select a valid city from the India location hierarchy."),
  localityId: recordId("Select a valid locality within the chosen city.")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  customLocalityName: z.string().trim().max(120).optional().nullable(),
  subLocalityId: recordId().optional().nullable(),
  societyName: z.string().trim().max(160).optional().nullable(),
  privateAddress: z.string().trim().max(400).optional().nullable(),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Indian PIN code must be 6 digits.")
    .optional()
    .nullable()
    .or(z.literal("")),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  title: z.string().trim().max(160).optional().nullable(),
  description: z.string().trim().max(6000).optional().nullable(),
  highlightsText: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
  price: z.coerce.number().finite().nonnegative("Price cannot be negative.").max(100000000000).default(0),
  priceFrequency: z.enum(PRICE_FREQUENCY_VALUES).optional().nullable(),
  securityDeposit: z.coerce.number().finite().nonnegative().max(10000000000).optional().nullable(),
  maintenanceMonthly: z.coerce.number().finite().nonnegative().max(100000000).optional().nullable(),
  isPriceNegotiable: z.boolean().default(false),
  bedrooms: z.coerce.number().int().min(0).max(20).optional().nullable(),
  bathrooms: z.coerce.number().int().min(0).max(20).optional().nullable(),
  balconies: z.coerce.number().int().min(0).max(15).optional().nullable(),
  carpetAreaSqft: z.coerce.number().finite().positive().max(10000000).optional().nullable(),
  builtUpAreaSqft: z.coerce.number().finite().positive().max(10000000).optional().nullable(),
  superBuiltUpAreaSqft: z.coerce.number().finite().positive().max(10000000).optional().nullable(),
  plotAreaSqft: z.coerce.number().finite().positive().max(50000000).optional().nullable(),
  floorNumber: z.coerce.number().int().min(-3).max(150).optional().nullable(),
  totalFloors: z.coerce.number().int().min(1).max(150).optional().nullable(),
  coveredParkingCount: z.coerce.number().int().min(0).max(100).default(0),
  openParkingCount: z.coerce.number().int().min(0).max(100).default(0),
  furnishingStatus: furnishingStatusSchema.optional().nullable(),
  facing: facingDirectionSchema.optional().nullable(),
  possessionStatus: possessionStatusSchema.default("READY_TO_MOVE"),
  availableFrom: z.string().trim().max(32).optional().nullable(),
  propertyAgeYears: z.coerce.number().int().min(0).max(150).optional().nullable(),
  reraRegistrationNo: z.string().trim().max(80).optional().nullable(),
  contactPreference: z.enum(CONTACT_PREFERENCE_VALUES).default("PLATFORM_ENQUIRY"),
  advertiserDisplayName: z.string().trim().max(140).optional().nullable(),
  organizationId: recordId().optional().nullable(),
  assignedToUserId: z.string().min(1).max(80).optional().nullable(),
  projectId: recordId().optional().nullable(),
  amenityIds: z.array(recordId()).max(40).default([]),
  dynamicAttributes: z.record(z.string().trim().max(80), z.unknown()).default({}),
  media: z.array(propertyMediaInputSchema).max(40).default([]),
});

export const propertyPostingMutationSchema = basePostingObjectSchema.superRefine(
  (data, ctx) => {
    const hasLocalityId = Boolean(data.localityId && data.localityId.trim().length > 0);
    const hasCustomLocality = Boolean(
      data.customLocalityName && data.customLocalityName.trim().length >= 2
    );
    if (!hasLocalityId && !hasCustomLocality) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a verified locality or enter a locality/area name (at least 2 characters).",
        path: ["localityId"],
      });
    }

    if (
      data.floorNumber !== undefined &&
      data.floorNumber !== null &&
      data.totalFloors !== undefined &&
      data.totalFloors !== null &&
      data.floorNumber > data.totalFloors
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Floor number cannot exceed total building floors.",
        path: ["floorNumber"],
      });
    }

    if ((data.latitude != null) !== (data.longitude != null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both latitude and longitude must be provided together.",
        path: ["latitude"],
      });
    }

    if (data.mode === "SUBMIT") {
      if (!data.title || data.title.trim().length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Provide a clear listing title of at least 10 characters before submitting.",
          path: ["title"],
        });
      }
      if (!data.description || data.description.trim().length < 30) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Provide a property description of at least 30 characters before submitting.",
          path: ["description"],
        });
      }
      if (!data.price || data.price <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Asking price or monthly rent must be greater than zero.",
          path: ["price"],
        });
      }
      if (!data.privateAddress || data.privateAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Complete address details (kept private from public viewers) are required for moderation review.",
          path: ["privateAddress"],
        });
      }
    }
  }
);

export type PropertyPostingMutationInput = z.infer<typeof propertyPostingMutationSchema>;

export const ownerPropertyStatusActionSchema = z
  .object({
    action: z.enum(OWNER_STATUS_ACTION_VALUES),
    reason: z.string().trim().max(500).optional(),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict();

export const propertyPostingSettingsUpdateSchema = z
  .object({
    maxImages: z.coerce.number().int().min(1).max(30),
    maxFloorPlans: z.coerce.number().int().min(0).max(10),
    maxVideos: z.coerce.number().int().min(0).max(5),
    maxBrochures: z.coerce.number().int().min(0).max(5),
    maxImageSizeMb: z.coerce.number().int().min(1).max(10),
    maxVideoSizeMb: z.coerce.number().int().min(5).max(50),
    maxDocumentSizeMb: z.coerce.number().int().min(1).max(10),
    requireCoverImage: z.boolean(),
    requireModeration: z.boolean(),
    reReviewOnCriticalEdit: z.boolean(),
    allowPausePublished: z.boolean(),
    allowedPurposes: z.array(z.enum(["BUY", "RENT", "LEASE"])).min(1).max(3),
    allowedRoles: z
      .array(z.enum(["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF"]))
      .min(1)
      .max(5),
    submissionGuidance: z.string().trim().max(1000).optional().nullable(),
    showOwnerAnalytics: z.boolean().optional().default(true),
    ownerMaxActiveListings: z.coerce.number().int().min(1).max(500).optional().default(25),
    ownerMaxDraftListings: z.coerce.number().int().min(1).max(500).optional().default(25),
    allowAgencyCreation: z.boolean().optional(),
    agencyInvitationExpiryDays: z.coerce.number().int().min(1).max(30).optional(),
    maxAgencyMembers: z.coerce.number().int().min(2).max(500).optional(),
    requireAgencyVerificationForPosting: z.boolean().optional(),
    showBrokerAnalytics: z.boolean().optional(),
  })
  .strict();

export type PropertyPostingSettingsInput = z.infer<typeof propertyPostingSettingsUpdateSchema>;

export type PostPropertyConfigPayload = Extract<
  CmsSectionInput,
  { type: "POST_PROPERTY_CONFIG" }
>["payload"];

export const DEFAULT_POST_PROPERTY_CMS_CONFIG: PostPropertyConfigPayload = {
  pageEyebrow: "List Your Property on property25",
  pageTitle: "Post Your Residential, Commercial, PG or Land Listing",
  pageSubtitle:
    "Follow the guided step-by-step wizard to add verified property details, INR pricing, photos, and floor plans for moderation approval.",
  bannerImageUrl: "/images/hero/luxury-living-interior.jpg",
  bannerImageAlt: "Contemporary sunlit residential interior in India",
  stepGuidance: {
    purpose: {
      title: "Select Listing Purpose",
      subtitle: "Choose whether you want to sell outright, rent monthly, or offer a commercial/land lease.",
      helperTip: "Only categories eligible for your selected purpose appear in Step 2.",
    },
    categoryType: {
      title: "Property Category & Subtype",
      subtitle: "Pick the exact property classification from our India taxonomy so specifications adapt automatically.",
      helperTip: "Changing subtype checks field compatibility before discarding unrelated answers.",
    },
    location: {
      title: "India Location & Private Address",
      subtitle: "Select city and locality for public discovery while keeping exact house or flat address private.",
      helperTip: "Street/unit address is visible only to moderators until you share it directly.",
    },
    specifications: {
      title: "Dynamic Specifications & Layout",
      subtitle: "Complete tailored dimensions and subtype fields powered by taxonomy rules.",
      helperTip: "Carpet area reflects RERA net usable space inside walls.",
    },
    pricing: {
      title: "Transparent INR Pricing & Availability",
      subtitle: "Enter exact numerical prices—we display readable Crore, Lakh, or Monthly values automatically.",
      helperTip: "Rate per sq.ft. computes accurately from compatible area measurements.",
    },
    amenities: {
      title: "Amenities & Features",
      subtitle: "Highlight real building, utility, safety, and sustainability amenities available on site.",
      helperTip: "Select only verified site amenities to maintain high buyer trust.",
    },
    media: {
      title: "Photos, Videos & Floor Plans",
      subtitle: "Upload high-clarity images, architectural floor plans, or walkthrough videos and choose your cover image.",
      helperTip: "Cover images lead search result cards and detail showcases.",
    },
    descriptionAdvertiser: {
      title: "Description & Advertiser Presentation",
      subtitle: "Summarize layout advantages, connectivity, and select privacy-preserving contact preferences.",
      helperTip: "Personal mobile numbers and private emails never appear on public pages.",
    },
    reviewSubmit: {
      title: "Review & Submit for Moderation",
      subtitle: "Inspect your complete summary before sending your listing to our verification queue.",
      helperTip: "You can save drafts anytime and return from your dashboard before submitting.",
    },
  },
  propertyTypeHints: {
    APARTMENT:
      "Highlight balcony orientation, natural cross-ventilation, lift count, covered car bays, and society power backup.",
    VILLA:
      "Emphasize plot footprint alongside built-up floors, private lawn space, setback clearances, and gated security.",
    RESIDENTIAL_PLOT:
      "Confirm plot area (sq.ft./sq.yd.), front road width in feet, corner open sides, boundary wall, and RERA/authority allotment.",
    PG_ACCOMMODATION:
      "Specify resident preference, room sharing type, monthly bed tariff, meal inclusions, Wi-Fi/AC, and notice terms.",
    COMMERCIAL_OFFICE:
      "Include carpet area efficiency, workstation count, private cabins, meeting rooms, wet pantry, and HVAC provisions.",
    WAREHOUSE:
      "Detail clear ceiling height, dock/loading access, industrial floor capacity, 3-phase power load, and highway approach.",
  },
  uploadGuidanceTitle: "Media Quality & Policy Checklist",
  uploadGuidanceBody:
    "Upload bright daytime photography in JPEG, PNG, or WEBP format plus clear PDF or image floor plans. Listings must pass moderation before appearing publicly.",
  submissionSuccessHeading: "Listing Submitted for Verification Review",
  submissionSuccessBody:
    "Our moderation team reviews location accuracy, pricing clarity, and uploaded media before publishing your property live on property25.",
  ctaButtonLabel: "Submit Listing for Review",
  seoTitle: "Post Your Property Free Online | Sell, Rent or Lease | property25",
  seoDescription:
    "List residential flats, villas, commercial offices, PG accommodations, warehouses, and plots across India with verified moderation on property25.",
};

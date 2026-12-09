import { z } from "zod";
import type { CmsSectionInput } from "@/validations/cms";

export const propertySlugParamSchema = z
  .string()
  .trim()
  .min(1, "Property slug is required.")
  .max(220, "Property slug is too long.")
  .regex(/^[a-z0-9][a-z0-9-]*$/i, "Invalid property slug format.");

export const propertyDetailQuerySchema = z.object({
  preview: z.enum(["true", "false"]).optional(),
});

export const relatedPropertiesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(8).default(4),
});

export const REPORT_REASON_VALUES = [
  "INCORRECT_PRICE",
  "ALREADY_SOLD_RENTED",
  "WRONG_LOCATION",
  "MISLEADING_PHOTOS",
  "SPAM_OR_DUPLICATE",
] as const;

export const propertyReportContractSchema = z
  .object({
    reason: z.enum(REPORT_REASON_VALUES),
    notes: z.string().trim().max(600).optional(),
  })
  .strict();

export type PropertyDetailConfigPayload = Extract<
  CmsSectionInput,
  { type: "PROPERTY_DETAIL_CONFIG" }
>["payload"];

export const DEFAULT_PROPERTY_DETAIL_CMS_CONFIG: PropertyDetailConfigPayload = {
  layoutVariant: "gallery-top",
  sectionOrder: [
    "overview",
    "pricing",
    "specifications",
    "amenities",
    "floorPlans",
    "location",
    "related",
  ],
  visibility: {
    showGallery: true,
    showHighlights: true,
    showOverview: true,
    showPriceAreaBreakdown: true,
    showDynamicSpecifications: true,
    showAmenities: true,
    showFloorPlans: true,
    showLocationMap: true,
    showAdvertiserCard: true,
    showRelatedProperties: true,
    showComplianceDisclaimer: true,
    showFaqs: true,
  },
  headings: {
    highlightsHeading: "Key Highlights",
    overviewHeading: "Property Overview",
    priceBreakdownHeading: "Price & Area Breakdown",
    specificationsHeading: "Detailed Specifications",
    amenitiesHeading: "Amenities & Features",
    floorPlansHeading: "Floor Plans & Layouts",
    locationHeading: "Location & Connectivity",
    advertiserCardTitle: "Listed By",
    relatedHeading: "Similar Properties Nearby",
    relatedSubheading:
      "Active listings matched by city, locality, asset category, and price band.",
  },
  labels: {
    verifiedBadgeText: "property25 Verified",
    reraBadgePrefix: "RERA",
    saveButtonLabel: "Save",
    shareButtonLabel: "Share",
    reportButtonLabel: "Report",
    contactCtaLabel: "Contact Advertiser",
    siteVisitCtaLabel: "Schedule Site Visit",
    brochureCtaLabel: "Download Brochure",
    enquiryPhaseNotice:
      "Your contact details are shared only with this listing's verified advertiser or authorized representative when you submit an enquiry.",
    locationMapNotice:
      "Locality hierarchy and geographic coordinates reflect recorded listing details. Exact unit or tower address is shared directly by the advertiser upon enquiry.",
  },
  mediaPolicy: {
    enableLightbox: true,
    enableCategoryTabs: true,
    maxInitialGalleryThumbs: 5,
    emptyMediaFallbackText: "Architectural photos are pending upload for this listing.",
  },
  relatedConfig: {
    maxCards: 4,
    emptyRelatedMessage:
      "No other active listings match this locality and property category yet. Explore broader results in the marketplace directory.",
  },
  complianceDisclaimer:
    "property25 displays listing details, statutory RERA identifiers, area measurements, and advertiser business verification strictly as recorded and reviewed on the platform. Independent legal due diligence and on-site verification are recommended prior to any financial commitment.",
  seoTitleTemplate: "{title} in {locality}, {city} | property25",
  seoDescriptionTemplate:
    "Explore {type} {purpose} in {locality}, {city} listed at {price}. Inspect verified specifications, area breakdown, amenities, and advertiser details on property25.",
  defaultOgImageUrl: "/images/hero/luxury-living-interior.jpg",
};

export function interpolateDetailTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, key: string) => {
    return vars[key] ?? "";
  });
}

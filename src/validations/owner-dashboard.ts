import { z } from "zod";
import type { CmsSectionInput } from "@/validations/cms";

export const OWNER_PROPERTY_SORT_VALUES = [
  "updated_desc",
  "price_asc",
  "price_desc",
  "views_desc",
] as const;
export type OwnerPropertySortValue = (typeof OWNER_PROPERTY_SORT_VALUES)[number];

export const PUBLIC_CONTACT_PREFERENCE_VALUES = [
  "ENQUIRY_AND_PHONE",
  "ENQUIRY_ONLY",
  "PHONE_ONLY",
] as const;
export type PublicContactPreferenceValue =
  (typeof PUBLIC_CONTACT_PREFERENCE_VALUES)[number];

export const OWNER_ANALYTICS_RANGE_VALUES = [7, 30, 90] as const;

export const ownerAnalyticsQuerySchema = z.object({
  rangeDays: z.coerce
    .number()
    .int()
    .refine((v) => v === 7 || v === 30 || v === 90, {
      message: "Range must be 7, 30, or 90 days.",
    })
    .default(30),
});

export const ownerEnquiryListQuerySchema = z.object({
  propertyId: z.string().trim().min(1).max(80).optional(),
  status: z
    .enum(["ALL", "NEW", "CONTACTED", "SITE_VISIT_SCHEDULED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST", "SPAM"])
    .default("ALL"),
  intent: z
    .enum(["ALL", "BUY_ENQUIRY", "RENT_ENQUIRY", "SITE_VISIT_REQUEST", "CALLBACK_REQUEST", "BROCHURE_REQUEST"])
    .default("ALL"),
  /** Buyer name, message, property title or reference. */
  q: z.string().trim().max(80).optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  receivedWithinDays: z.coerce.number().int().min(1).max(365).optional(),
  /** Loads one enquiry whatever page it is on, for links from notifications. */
  enquiryId: z.string().trim().min(1).max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const ownerNotificationListQuerySchema = z.object({
  filter: z.enum(["ALL", "UNREAD"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export const ownerNotificationActionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("MARK_ALL_READ"),
    })
    .strict(),
  z
    .object({
      action: z.literal("MARK_READ"),
      notificationId: z.string().trim().min(1).max(80),
    })
    .strict(),
]);

export const ownerProfileUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    displayName: z.string().trim().max(120).optional().nullable(),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, "Enter a valid 10 to 15 digit Indian or international phone number.")
      .optional()
      .nullable()
      .or(z.literal("").transform(() => null)),
    city: z.string().trim().max(80).optional().nullable(),
    preferredCity: z.string().trim().max(80).optional().nullable(),
    ownershipType: z.string().trim().max(60).optional().nullable(),
    bio: z.string().trim().max(600).optional().nullable(),
    publicIdentifier: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9][a-z0-9-]{2,48}[a-z0-9]$/, "Public identifier must use lowercase letters, numbers, and hyphens (4-50 characters).")
      .optional()
      .nullable()
      .or(z.literal("").transform(() => null)),
    publicContactPreference: z
      .enum(PUBLIC_CONTACT_PREFERENCE_VALUES)
      .default("ENQUIRY_AND_PHONE"),
    showPublicProfile: z.boolean().default(false),
  })
  .strict();

export type OwnerProfileUpdateInput = z.infer<typeof ownerProfileUpdateSchema>;

export const ownerSettingsUpdateSchema = z
  .object({
    emailEnquiries: z.boolean(),
    emailSavedSearches: z.boolean(),
    productUpdates: z.boolean(),
    securityAlerts: z.boolean(),
    publicContactPreference: z
      .enum(PUBLIC_CONTACT_PREFERENCE_VALUES)
      .default("ENQUIRY_AND_PHONE"),
    showPublicProfile: z.boolean().default(false),
  })
  .strict();

export type OwnerSettingsUpdateInput = z.infer<typeof ownerSettingsUpdateSchema>;

export const ownerAdminFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z
    .enum(["ALL", "ACTIVE", "PENDING_VERIFICATION", "SUSPENDED", "DEACTIVATED"])
    .default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export const ownerAdminStatusUpdateSchema = z
  .object({
    action: z.enum(["SUSPEND", "REACTIVATE"]),
    reason: z.string().trim().min(5).max(500),
    pauseActiveListings: z.boolean().optional().default(true),
  })
  .strict();

export const adminPendingRevisionDecisionSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT"]),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.decision === "REJECT" && (!val.reason || val.reason.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a clear reason (at least 5 characters) when rejecting a listing revision.",
        path: ["reason"],
      });
    }
  });

export type OwnerDashboardConfigPayload = Extract<
  CmsSectionInput,
  { type: "OWNER_DASHBOARD_CONFIG" }
>["payload"];

export const DEFAULT_OWNER_DASHBOARD_CMS_CONFIG: OwnerDashboardConfigPayload = {
  welcomeEyebrow: "Property Owner & Landlord Console",
  welcomeHeading: "Manage Your Properties, Moderation Status & Performance",
  welcomeSubtitle:
    "Track live residential and commercial inventory, review verification updates, upload high-resolution media, and monitor genuine buyer and tenant interest.",
  onboardingTitle: "List Your First Property on property25",
  onboardingDescription:
    "Publish verified apartments, villas, builder floors, plots, PGs, or commercial spaces directly as an owner. Draft anytime, upload crisp photos and floor plans, and submit for transparent moderation.",
  onboardingCtaLabel: "Post Your First Property",
  emptyInventoryImageUrl: "/images/hero/luxury-living-interior.jpg",
  emptyInventoryImageAlt: "Bright residential living space ready to list on property25",
  showAnalyticsCards: true,
  showPerformanceWidget: true,
  showEnquiryPreview: true,
  showPendingActions: true,
  quickActions: [
    {
      id: "post-new-property",
      label: "Post New Property",
      description: "Launch the 9-step guided property submission wizard",
      href: "/post-property",
      badge: "Start",
    },
    {
      id: "manage-inventory",
      label: "Manage My Inventory",
      description: "Filter drafts, active listings, paused units, and sold/rented archive",
      href: "/dashboard/owner/properties",
    },
    {
      id: "view-enquiries",
      label: "Check Buyer Enquiries",
      description: "Inspect incoming enquiries sent from your property25 listings",
      href: "/dashboard/owner/enquiries",
    },
    {
      id: "owner-profile",
      label: "Update Owner Profile",
      description: "Control public display name, preferred city, and contact preferences",
      href: "/dashboard/owner/profile",
    },
  ],
  ownerTips: [
    {
      id: "tip-cover-photo",
      title: "Bright Cover Photo First",
      body: "Use a clear daytime photo of the living room or the front of the building as your cover.",
    },
    {
      id: "tip-rera-carpet",
      title: "Verify Carpet & RERA Details",
      body: "Enter the exact carpet area or plot size, and the RERA number if your project has one. Reviewers check these details.",
    },
    {
      id: "tip-revision-safety",
      title: "Live Listings Stay Online During Edits",
      body: "When you update an active property while re-review is enabled, your published page remains live until moderators approve your revision.",
    },
  ],
  verificationNoticeTitle: "Owner Verification & Moderation Standards",
  verificationNoticeBody:
    "Every submitted property undergoes verification before going live publicly. Personal street addresses, private email addresses, and account credentials are never shown on public search pages.",
  analyticsDisclaimer:
    "View counts record qualified public detail visits only, excluding owner/admin previews and rapid refresh duplicates.",
  enquiryFeatureNotice:
    "Enquiries that buyers send from your Property25 listings appear here.",
  seoTitle: "Owner & Landlord Dashboard | property25",
  seoDescription:
    "Manage your property25 property listings, moderation timeline, analytics, notifications, and owner profile settings.",
};

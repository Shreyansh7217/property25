import { z } from "zod";
import type { CmsSectionInput } from "@/validations/cms";
import { PUBLIC_CONTACT_PREFERENCE_VALUES } from "@/validations/owner-dashboard";

export const AGENCY_INVITABLE_ROLES = ["ADMIN", "MANAGER", "AGENT", "STAFF"] as const;
export type AgencyInvitableRoleValue = (typeof AGENCY_INVITABLE_ROLES)[number];

export const AGENCY_ALL_ROLES = ["OWNER", "ADMIN", "MANAGER", "AGENT", "STAFF"] as const;
export type AgencyRoleValue = (typeof AGENCY_ALL_ROLES)[number];

export const AGENCY_ROLE_LABELS: Record<
  AgencyRoleValue,
  { label: string; badge: string; description: string }
> = {
  OWNER: {
    label: "Agency Owner",
    badge: "AGENCY_OWNER",
    description:
      "Full authority over agency profile, team memberships, invitations, shared inventory, property assignments, and analytics.",
  },
  ADMIN: {
    label: "Agency Admin",
    badge: "AGENCY_ADMIN",
    description:
      "Manages team memberships, shared inventory, property assignments, and agency reporting.",
  },
  MANAGER: {
    label: "Agency Manager",
    badge: "AGENCY_MANAGER",
    description:
      "Oversees permitted agents, assigns properties, reviews inventory, and views agency reports.",
  },
  AGENT: {
    label: "Real Estate Agent",
    badge: "AGENT",
    description:
      "Manages properties specifically assigned to them and creates new drafts when permitted.",
  },
  STAFF: {
    label: "Viewer (Read-Only)",
    badge: "VIEWER",
    description:
      "Read-only visibility into authorized agency listings and non-sensitive activity.",
  },
};

export const safeOptionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (v) => v.length === 0 || /^https:\/\//i.test(v),
    "Website URL must begin with https://"
  )
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

export const safePublicIdentifier = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9][a-z0-9-]{2,48}[a-z0-9]$/,
    "Public handle must use lowercase letters, numbers, and hyphens (4-50 characters)."
  )
  .optional()
  .nullable()
  .or(z.literal("").transform(() => null));

export const safePhoneOptional = z
  .string()
  .trim()
  .regex(
    /^\+?[0-9]{10,15}$/,
    "Enter a valid 10 to 15 digit Indian or international phone number."
  )
  .optional()
  .nullable()
  .or(z.literal("").transform(() => null));

export const agencyCreateSchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    legalName: z.string().trim().max(160).optional().nullable(),
    description: z.string().trim().max(1000).optional().nullable(),
    headquartersCity: z.string().trim().min(2).max(80),
    address: z.string().trim().max(300).optional().nullable(),
    contactEmail: z.string().trim().email("Enter a valid business email address.").max(120),
    contactPhone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, "Enter a valid business contact phone number."),
    websiteUrl: safeOptionalUrl,
    reraRegistrationNo: z.string().trim().max(80).optional().nullable(),
    gstin: z.string().trim().max(30).optional().nullable(),
    establishedYear: z.coerce.number().int().min(1947).max(2030).optional().nullable(),
    publicIdentifier: safePublicIdentifier,
  })
  .strict();

export type AgencyCreateInput = z.infer<typeof agencyCreateSchema>;

export const agencyProfileUpdateSchema = agencyCreateSchema.extend({
  expectedVersion: z.coerce.number().int().positive(),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val.length === 0 ||
        val.startsWith("/api/media/file/") ||
        val.startsWith("/images/") ||
        /^https:\/\//i.test(val),
      "Logo URL must use a verified uploaded asset or HTTPS URL."
    )
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  logoAssetId: z.string().cuid().optional().nullable(),
});

export type AgencyProfileUpdateInput = z.infer<typeof agencyProfileUpdateSchema>;

export const agencyInviteCreateSchema = z
  .object({
    inviteeEmail: z.string().trim().toLowerCase().email().max(160),
    intendedRole: z.enum(AGENCY_INVITABLE_ROLES).default("AGENT"),
  })
  .strict();

export const agencyInviteAcceptSchema = z
  .object({
    token: z.string().trim().min(16).max(160),
  })
  .strict();

export const agencyMemberUpdateSchema = z
  .object({
    role: z.enum(AGENCY_INVITABLE_ROLES).optional(),
    status: z.enum(["ACTIVE", "SUSPENDED", "REVOKED"]).optional(),
    title: z.string().trim().max(80).optional().nullable(),
    reraAgentNo: z.string().trim().max(80).optional().nullable(),
    transferToUserId: z.string().min(1).max(80).optional().nullable(),
  })
  .strict();

export const propertyAssignmentMutationSchema = z
  .object({
    propertyId: z.string().cuid("Valid property ID is required."),
    assignedToUserId: z.string().min(1).max(80).nullable(),
    note: z.string().trim().max(400).optional().nullable(),
  })
  .strict();

export const enquiryAssignmentMutationSchema = z
  .object({
    enquiryId: z.string().cuid("Valid enquiry ID is required."),
    assignedToUserId: z.string().min(1).max(80).nullable(),
    note: z.string().trim().max(400).optional().nullable(),
  })
  .strict();

export const brokerProfileUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    displayName: z.string().trim().max(120).optional().nullable(),
    agencyName: z.string().trim().max(120).optional().nullable(),
    businessEmail: z
      .string()
      .trim()
      .email("Enter a valid business email.")
      .max(120)
      .optional()
      .nullable()
      .or(z.literal("").transform(() => null)),
    businessPhone: safePhoneOptional,
    city: z.string().trim().min(2).max(80).optional().nullable(),
    reraRegistrationNo: z.string().trim().max(80).optional().nullable(),
    bio: z.string().trim().max(600).optional().nullable(),
    operatingAreas: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
    publicIdentifier: safePublicIdentifier,
    publicContactPreference: z
      .enum(PUBLIC_CONTACT_PREFERENCE_VALUES)
      .default("ENQUIRY_AND_PHONE"),
    showPublicProfile: z.boolean().default(false),
  })
  .strict();

export const brokerSettingsUpdateSchema = z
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

export const adminBrokerFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  verificationStatus: z
    .enum(["ALL", "NOT_SUBMITTED", "PENDING_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"])
    .default("ALL"),
  accountStatus: z
    .enum(["ALL", "ACTIVE", "PENDING_VERIFICATION", "SUSPENDED", "DEACTIVATED"])
    .default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export const adminAgencyListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z
    .enum(["ALL", "PENDING_VERIFICATION", "VERIFIED", "SUSPENDED", "REJECTED"])
    .default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export const adminAgencyDecisionSchema = z
  .object({
    decision: z.enum(["VERIFIED", "REJECTED", "SUSPENDED", "REACTIVATE"]),
    reason: z.string().trim().max(600).optional().default(""),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      (val.decision === "REJECTED" || val.decision === "SUSPENDED") &&
      val.reason.trim().length < 5
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a clear reason (at least 5 characters) when rejecting or suspending an agency.",
        path: ["reason"],
      });
    }
  });

export type BrokerDashboardConfigPayload = Extract<
  CmsSectionInput,
  { type: "BROKER_DASHBOARD_CONFIG" }
>["payload"];

export const DEFAULT_BROKER_DASHBOARD_CMS_CONFIG: BrokerDashboardConfigPayload = {
  welcomeEyebrow: "Broker & Agency Operations Console",
  welcomeHeading: "Manage Your Real Estate Brokerage, Agency Inventory & Team",
  welcomeSubtitle:
    "Oversee active and pending residential or commercial inventory, coordinate multi-agent property assignments, track verified views, and prepare your CRM pipeline.",
  onboardingTitle: "Launch Your Brokerage Portfolio on property25",
  onboardingDescription:
    "Operate independently as a verified Channel Partner or establish a multi-agent Real Estate Agency with shared inventory, role-scoped permissions, and property assignments.",
  onboardingCtaLabel: "Post Your First Listing",
  bannerImageUrl: "/images/categories/commercial-offices.jpg",
  bannerImageAlt: "Contemporary metropolitan brokerage tower and commercial portfolio",
  inventoryTitle: "Brokerage & Agency Property Inventory",
  inventoryIntro:
    "Filter across your personal listings, agent assignments, and agency-managed units without altering underlying property ownership.",
  inventoryEmptyHeading: "No Properties Found in This Scope",
  inventoryEmptyDescription:
    "Post a new listing or ask your agency manager to assign properties to your agent profile.",
  agencyTitle: "Real Estate Agency Management",
  agencyOnboardingDescription:
    "Create your agency organization to invite licensed agents, assign listings cleanly, and collaborate across shared inventory once verified.",
  teamHeading: "Agency Team & Role Permissions",
  invitationGuidance:
    "Invitations generate single-use expiring cryptographic links sent via your configured email provider. Invitees must sign in and explicitly accept before access activates.",
  roleExplanationCopy:
    "Agency Owners and Managers assign agency listings; Agents access assigned units and their own drafts; Viewers have read-only inventory visibility.",
  crmHeading: "Brokerage Leads & CRM Pipeline",
  crmIntro:
    "Inspect incoming buyer or tenant enquiries scoped strictly to your authorized brokerage or assigned agent portfolio.",
  crmEmptyTitle: "No Enquiry Leads Recorded Yet",
  crmEmptyDescription:
    "Genuine enquiries linked to your brokerage or agency properties appear automatically. Full public property lead-capture forms arrive in Prompt 13.",
  analyticsHeading: "Brokerage Performance & View Analytics",
  analyticsMetricsNote:
    "Analytics strictly aggregate qualified public detail visits, recorded enquiries, and buyer favorites—excluding broker/admin previews and duplicate refreshes.",
  analyticsEmptyDescription:
    "Publish properties and share approved listings to start observing genuine buyer interest over 7, 30, and 90 day intervals.",
  profileGuidance:
    "Changes to core business registration fields trigger business verification re-review to protect marketplace trust.",
  settingsGuidance:
    "Control notification alerts, public callback preferences, and account security from one consolidated workspace.",
  verificationNoticeTitle: "Broker & Agency Verification Standards",
  verificationNoticeBody:
    "Submitting registration or RERA credentials begins administrative review. Official verified badges unlock only after explicit platform approval.",
  showAnalyticsWidget: true,
  showAssignedSection: true,
  showAgencyActivity: true,
  showCrmSection: true,
  showVerificationBanner: true,
  quickActions: [
    {
      id: "broker-post-property",
      label: "Post New Property",
      description: "Launch the 9-step guided property wizard for client or agency inventory",
      href: "/post-property",
      badge: "Listing",
    },
    {
      id: "broker-manage-inventory",
      label: "Manage Inventory",
      description: "Inspect personal, assigned, draft, and agency-wide properties",
      href: "/dashboard/broker/properties",
    },
    {
      id: "broker-agency-team",
      label: "Agency & Team",
      description: "Invite licensed agents, configure roles, and assign properties",
      href: "/dashboard/broker/agency",
    },
    {
      id: "broker-leads-crm",
      label: "Lead Pipeline (CRM)",
      description: "Review recorded client enquiries and agent assignment readiness",
      href: "/dashboard/broker/leads",
    },
  ],
  seoTitle: "Broker & Agency Dashboard | property25",
  seoDescription:
    "Manage independent broker listings, multi-agent real estate agencies, property assignments, verification status, and brokerage analytics on property25.",
};

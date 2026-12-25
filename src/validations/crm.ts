import { z } from "zod";
import type { CmsSectionInput } from "@/validations/cms";

const INDIAN_PHONE_REGEX = /^(?:\+91[\-\s]?)?[6-9]\d{9}$/;

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return raw.trim();
}

export const ENQUIRY_INTENTS = [
  "BUY_ENQUIRY",
  "RENT_ENQUIRY",
  "CALLBACK_REQUEST",
  "SITE_VISIT_REQUEST",
  "BROCHURE_REQUEST",
] as const;

export type EnquiryIntentValue = (typeof ENQUIRY_INTENTS)[number];

export const ENQUIRY_CONTACT_METHODS = ["PHONE", "EMAIL", "WHATSAPP", "ANY"] as const;
export type EnquiryContactMethodValue = (typeof ENQUIRY_CONTACT_METHODS)[number];

export const LEAD_PIPELINE_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "INTERESTED",
  "SITE_VISIT_SCHEDULED",
  "SITE_VISIT_COMPLETED",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
  "NOT_INTERESTED",
  "SPAM",
] as const;

export type LeadStatusValue = (typeof LEAD_PIPELINE_STATUSES)[number];

export const LEAD_PRIORITIES = ["HOT", "WARM", "COLD"] as const;
export type LeadPriorityValue = (typeof LEAD_PRIORITIES)[number];

export const SITE_VISIT_STATUSES = [
  "REQUESTED",
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "RESCHEDULED",
  "RESCHEDULE_REQUESTED",
  "COMPLETED",
  "CANCELLED",
  "DECLINED",
  "NO_SHOW",
] as const;

export type SiteVisitStatusValue = (typeof SITE_VISIT_STATUSES)[number];

export const FOLLOW_UP_STATUSES = ["PENDING", "COMPLETED", "CANCELLED", "RESCHEDULED"] as const;
export type FollowUpStatusValue = (typeof FOLLOW_UP_STATUSES)[number];

export const VISIT_TIME_WINDOWS = [
  "Morning (10:00 AM – 12:30 PM IST)",
  "Afternoon (12:30 PM – 4:00 PM IST)",
  "Evening (4:00 PM – 7:00 PM IST)",
] as const;

export const ALLOWED_LEAD_STATUS_TRANSITIONS: Record<LeadStatusValue, readonly LeadStatusValue[]> = {
  NEW: ["CONTACTED", "QUALIFIED", "INTERESTED", "SITE_VISIT_SCHEDULED", "NOT_INTERESTED", "CLOSED_LOST", "SPAM"],
  CONTACTED: ["QUALIFIED", "INTERESTED", "SITE_VISIT_SCHEDULED", "NEGOTIATION", "NOT_INTERESTED", "CLOSED_LOST", "SPAM"],
  QUALIFIED: ["CONTACTED", "INTERESTED", "SITE_VISIT_SCHEDULED", "NEGOTIATION", "CLOSED_LOST", "NOT_INTERESTED"],
  INTERESTED: ["QUALIFIED", "SITE_VISIT_SCHEDULED", "SITE_VISIT_COMPLETED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED"],
  SITE_VISIT_SCHEDULED: ["CONTACTED", "SITE_VISIT_COMPLETED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED"],
  SITE_VISIT_COMPLETED: ["INTERESTED", "NEGOTIATION", "SITE_VISIT_SCHEDULED", "CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED"],
  NEGOTIATION: ["SITE_VISIT_COMPLETED", "CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED"],
  CLOSED_WON: [],
  CLOSED_LOST: ["NEW", "CONTACTED"],
  NOT_INTERESTED: ["CONTACTED"],
  SPAM: ["NEW"],
};

export function isCloseReasonRequired(status: LeadStatusValue): boolean {
  return status === "CLOSED_LOST" || status === "NOT_INTERESTED" || status === "SPAM";
}

export const BUYER_SAFE_STATUS_LABELS: Record<LeadStatusValue, { label: string; tone: "neutral" | "accent" | "success" | "warning" }> = {
  NEW: { label: "Sent to Advertiser", tone: "accent" },
  CONTACTED: { label: "Advertiser Responded", tone: "accent" },
  QUALIFIED: { label: "In Conversation", tone: "accent" },
  INTERESTED: { label: "In Conversation", tone: "accent" },
  SITE_VISIT_SCHEDULED: { label: "Site Visit Coordinated", tone: "success" },
  SITE_VISIT_COMPLETED: { label: "Site Visit Completed", tone: "success" },
  NEGOTIATION: { label: "Discussion In Progress", tone: "success" },
  CLOSED_WON: { label: "Finalized", tone: "success" },
  CLOSED_LOST: { label: "Closed", tone: "neutral" },
  NOT_INTERESTED: { label: "Closed", tone: "neutral" },
  SPAM: { label: "Closed", tone: "neutral" },
};

export const publicEnquiryCreateSchema = z
  .object({
    propertyId: z.string().cuid("Valid property listing identifier is required.").optional().nullable(),
    projectId: z.string().min(8, "Valid project identifier is required.").max(80).optional().nullable(),
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name (minimum 2 characters).")
      .max(100, "Full name cannot exceed 100 characters."),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(140),
    phone: z
      .string()
      .trim()
      .regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit Indian mobile number.")
      .transform(normalizeIndianPhone),
    intent: z.enum(ENQUIRY_INTENTS).default("BUY_ENQUIRY"),
    message: z
      .string()
      .trim()
      .min(10, "Include a brief enquiry note (minimum 10 characters).")
      .max(1500, "Message cannot exceed 1,500 characters."),
    preferredContactMethod: z.enum(ENQUIRY_CONTACT_METHODS).default("ANY"),
    preferredCallbackTime: z.string().trim().max(80).optional().nullable(),
    preferredVisitAt: z.string().trim().max(40).optional().nullable(),
    preferredVisitWindow: z.string().trim().max(80).optional().nullable(),
    budgetMinInr: z.coerce.number().int().min(0).max(500_000_000_000).optional().nullable(),
    budgetMaxInr: z.coerce.number().int().min(0).max(500_000_000_000).optional().nullable(),
    timelineNote: z.string().trim().max(120).optional().nullable(),
    consentAccepted: z
      .boolean()
      .refine((v) => v === true, "Privacy and contact consent acknowledgement is required."),
    whatsappOptIn: z.boolean().default(false),
    idempotencyKey: z.string().trim().min(8).max(120).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (!val.propertyId && !val.projectId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Valid property listing or project identifier is required.",
        path: ["propertyId"],
      });
    }
    if (val.intent === "SITE_VISIT_REQUEST" && !val.preferredVisitAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select your preferred date/time for a site visit request.",
        path: ["preferredVisitAt"],
      });
    }
    if (
      val.budgetMinInr != null &&
      val.budgetMaxInr != null &&
      val.budgetMaxInr > 0 &&
      val.budgetMaxInr < val.budgetMinInr
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Maximum budget must be greater than or equal to minimum budget.",
        path: ["budgetMaxInr"],
      });
    }
  });

export type PublicEnquiryCreateInput = z.infer<typeof publicEnquiryCreateSchema>;

export const publicListingRequestCreateSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name (minimum 2 characters).")
      .max(100, "Full name cannot exceed 100 characters."),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(140),
    phone: z
      .string()
      .trim()
      .regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit Indian mobile number.")
      .transform(normalizeIndianPhone),
    intention: z.enum(["SELL", "RENT", "LEASE"]).default("SELL"),
    propertyType: z
      .string()
      .trim()
      .min(2, "Select or enter the property type.")
      .max(80, "Property type cannot exceed 80 characters."),
    city: z
      .string()
      .trim()
      .min(2, "Select or enter the city.")
      .max(80, "City name cannot exceed 80 characters."),
    locality: z
      .string()
      .trim()
      .min(2, "Enter the locality or sector.")
      .max(120, "Locality cannot exceed 120 characters."),
    expectedPriceInr: z.string().trim().max(80).optional().nullable(),
    message: z
      .string()
      .trim()
      .min(10, "Provide a brief description of your property (minimum 10 characters).")
      .max(2000, "Message cannot exceed 2,000 characters."),
    consentAccepted: z
      .boolean()
      .refine((v) => v === true, "Privacy and contact consent acknowledgement is required."),
    websiteHoneypot: z.string().max(0).optional(),
  })
  .strict();

export type PublicListingRequestCreateInput = z.infer<typeof publicListingRequestCreateSchema>;

export const contactRevealRequestSchema = z
  .object({
    consentAccepted: z
      .boolean()
      .refine((v) => v === true, "Consent acknowledgement is required before revealing contact desk details."),
  })
  .strict();

export const buyerSiteVisitCancelSchema = z
  .object({
    reason: z.string().trim().min(3, "Provide a brief cancellation reason.").max(300),
  })
  .strict();

export const ownerEnquiryActionSchema = z
  .object({
    action: z.enum(["UPDATE_STATUS", "SCHEDULE_FOLLOW_UP", "RESPOND_VISIT"]),
    status: z.enum(["CONTACTED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED"]).optional(),
    closeReason: z.string().trim().max(300).optional().nullable(),
    note: z.string().trim().max(600).optional().nullable(),
    dueAt: z.string().trim().max(40).optional().nullable(),
    siteVisitId: z.string().cuid().optional(),
    visitDecision: z.enum(["CONFIRM", "RESCHEDULE_REQUEST", "DECLINE", "COMPLETE"]).optional(),
    proposedAt: z.string().trim().max(40).optional().nullable(),
  })
  .strict();

export const brokerLeadFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(["ALL", ...LEAD_PIPELINE_STATUSES]).default("ALL"),
  priority: z.enum(["ALL", ...LEAD_PRIORITIES]).default("ALL"),
  propertyId: z.string().trim().max(60).optional(),
  city: z.string().trim().max(80).optional(),
  assignedToUserId: z.string().trim().max(60).optional(),
  source: z.string().trim().max(60).optional(),
  followUpFilter: z.enum(["ALL", "DUE_TODAY", "OVERDUE", "UPCOMING"]).default("ALL"),
  dateFrom: z.string().trim().max(30).optional(),
  dateTo: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const leadStatusUpdateSchema = z
  .object({
    status: z.enum(LEAD_PIPELINE_STATUSES),
    reason: z.string().trim().max(400).optional().nullable(),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (isCloseReasonRequired(val.status) && (!val.reason || val.reason.trim().length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide a brief reason when marking a lead closed, not interested, or spam.",
        path: ["reason"],
      });
    }
  });

export const leadPriorityUpdateSchema = z
  .object({
    priority: z.enum(LEAD_PRIORITIES),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict();

export const leadQualificationUpdateSchema = z
  .object({
    qualificationNote: z.string().trim().max(500).optional().nullable(),
    budgetNote: z.string().trim().max(120).optional().nullable(),
    preferredLocality: z.string().trim().max(120).optional().nullable(),
    timelineNote: z.string().trim().max(120).optional().nullable(),
    financingStatus: z.string().trim().max(120).optional().nullable(),
  })
  .strict();

export const leadAssignSchema = z
  .object({
    assignedToUserId: z.string().min(1).max(80).nullable(),
    note: z.string().trim().max(300).optional().nullable(),
  })
  .strict();

export const leadBulkAssignSchema = z
  .object({
    leadIds: z.array(z.string().min(4).max(80)).min(1).max(50),
    assignedToUserId: z.string().min(1).max(80).nullable(),
    note: z.string().trim().max(300).optional().nullable(),
  })
  .strict();

export const brokerSiteVisitCreateSchema = z
  .object({
    scheduledAt: z.string().trim().min(10, "Provide a valid site visit date and time.").max(40),
    scheduledEndAt: z.string().trim().max(40).optional().nullable(),
    requestedWindow: z.string().trim().max(80).optional().nullable(),
    agentNotes: z.string().trim().max(500).optional().nullable(),
    assignedAgentId: z.string().min(1).max(80).optional().nullable(),
    buyerConfirmed: z.boolean().optional().default(false),
    confirmationNote: z.string().trim().max(300).optional().nullable(),
  })
  .strict()
  .superRefine((val, ctx) => {
    // Phase 20: Never mark a visit CONFIRMED unless explicit buyer confirmation details exist.
    if (val.buyerConfirmed && (!val.confirmationNote || val.confirmationNote.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmationNote"],
        message: "Provide buyer confirmation reference/note before marking a site visit confirmed.",
      });
    }
  });

export const leadNoteCreateSchema = z
  .object({
    content: z.string().trim().min(2, "Note cannot be empty.").max(2000),
  })
  .strict();

export const leadNoteUpdateSchema = z
  .object({
    noteId: z.string().cuid(),
    content: z.string().trim().min(2, "Note cannot be empty.").max(2000),
  })
  .strict();

export const followUpCreateSchema = z
  .object({
    dueAt: z.string().trim().min(10, "Choose a valid follow-up date and time.").max(40),
    note: z.string().trim().max(500).optional().nullable(),
    assignedToUserId: z.string().min(1).max(80).optional(),
  })
  .strict();

export const followUpUpdateSchema = z
  .object({
    action: z.enum(["COMPLETE", "RESCHEDULE", "CANCEL"]),
    dueAt: z.string().trim().max(40).optional().nullable(),
    outcome: z.string().trim().max(500).optional().nullable(),
  })
  .strict();

export const siteVisitRespondSchema = z
  .object({
    action: z.enum(["CONFIRM", "RESCHEDULE", "DECLINE", "COMPLETE", "CANCEL", "NO_SHOW"]),
    scheduledAt: z.string().trim().max(40).optional().nullable(),
    scheduledEndAt: z.string().trim().max(40).optional().nullable(),
    agentNotes: z.string().trim().max(500).optional().nullable(),
    outcomeNote: z.string().trim().max(500).optional().nullable(),
    cancellationReason: z.string().trim().max(300).optional().nullable(),
    assignedAgentId: z.string().min(1).max(80).optional().nullable(),
  })
  .strict();

export const crmPlatformSettingsUpdateSchema = z
  .object({
    supportedEnquiryTypes: z.array(z.enum(ENQUIRY_INTENTS)).min(1).max(5),
    statusLabels: z.record(z.string().max(40), z.string().trim().min(1).max(60)).optional().nullable(),
    priorityLabels: z.record(z.string().max(20), z.string().trim().min(1).max(40)).optional().nullable(),
    defaultFollowUpHours: z.coerce.number().int().min(1).max(168),
    duplicateWindowMinutes: z.coerce.number().int().min(1).max(1440),
    maxEnquiriesPerHourPerIp: z.coerce.number().int().min(1).max(120),
    siteVisitMinLeadHours: z.coerce.number().int().min(0).max(72),
    allowGuestEnquiries: z.boolean(),
    allowGuestSiteVisits: z.boolean(),
    allowOwnerFollowUps: z.boolean(),
    allowContactReveal: z.boolean(),
    enableEmailNotifications: z.boolean(),
    enableWhatsappNotifications: z.boolean(),
    retentionDays: z.coerce.number().int().min(30).max(3650),
    consentTextVersion: z.string().trim().min(1).max(30),
    consentTextBody: z.string().trim().min(20).max(600),
  })
  .strict();

export type CrmPlatformSettingsInput = z.infer<typeof crmPlatformSettingsUpdateSchema>;

export const adminCrmListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(["ALL", ...LEAD_PIPELINE_STATUSES]).default("ALL"),
  category: z
    .enum(["ALL", "PROPERTY_ENQUIRIES", "CALLBACKS", "LISTING_REQUESTS"])
    .default("ALL"),
  assignment: z.enum(["ALL", "ASSIGNED", "UNASSIGNED"]).default("ALL"),
  source: z.string().trim().max(40).default("ALL"),
  dateRange: z.enum(["ALL", "7d", "30d", "90d"]).default("ALL"),
  visitStatus: z.enum(["ALL", ...SITE_VISIT_STATUSES]).default("ALL"),
  outboxStatus: z
    .enum(["ALL", "PENDING", "PROCESSING", "SENT", "DEV_CAPTURED", "NOT_CONFIGURED", "FAILED", "DEAD_LETTER", "SKIPPED_OPT_OUT"])
    .default("ALL"),
  propertyId: z.string().trim().max(60).optional(),
  organizationId: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export type ContactAdvertiserConfigPayload = Extract<
  CmsSectionInput,
  { type: "CONTACT_ADVERTISER_CONFIG" }
>["payload"];

export type CrmPortalsConfigPayload = Extract<
  CmsSectionInput,
  { type: "CRM_PORTALS_CONFIG" }
>["payload"];

export const DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG: ContactAdvertiserConfigPayload = {
  modalHeading: "Contact Property Advertiser",
  modalDescription:
    "Send a verified enquiry directly to the authorized property owner, broker, or developer representative.",
  callbackHeading: "Request a Verified Callback",
  visitHeading: "Request an In-Person Site Visit",
  inputHelpText:
    "Share your preferred contact channel and genuine requirements so the advertiser can respond promptly.",
  privacyGuidance:
    "Your details are transmitted privately only to the authorized listing advertiser and never sold or published publicly.",
  consentLabel:
    "I authorize the property advertiser and property25 to contact me regarding this property enquiry in accordance with property25 privacy standards.",
  whatsappConsentLabel:
    "Send optional transactional WhatsApp updates for this enquiry or site visit (when WhatsApp messaging is enabled).",
  submitEnquiryCtaLabel: "Send Enquiry",
  submitCallbackCtaLabel: "Request Callback",
  submitVisitCtaLabel: "Request Site Visit",
  revealPhoneCtaLabel: "View Authorized Phone Desk",
  successHeading: "Enquiry Delivered to Advertiser",
  successBody:
    "Your enquiry has been persisted cleanly and routed to the verified property representative. Signed-in home seekers can track status updates in Buyer Enquiries.",
  visitSuccessHeading: "Site Visit Request Recorded",
  visitSuccessBody:
    "Your preferred date and time window have been sent to the advertiser. Please note a request awaits explicit advertiser confirmation before becoming a scheduled appointment.",
  errorMessageFallback:
    "We could not submit your enquiry right now. Please verify your contact details and try again.",
  editorialImageUrl: "/images/hero/luxury-living-interior.jpg",
  editorialImageAlt: "Verified Indian residential consultation interior",
  seoTitle: "Contact Property Advertiser | property25",
  seoDescription:
    "Connect securely with verified Indian property owners, brokers, and builders for enquiries and site visits.",
};

export const DEFAULT_CRM_PORTALS_CMS_CONFIG: CrmPortalsConfigPayload = {
  buyerHeading: "My Property Enquiries & Site Visits",
  buyerIntro:
    "Track your submitted enquiries, advertiser response stages, and site visit requests across property25 listings.",
  buyerEmptyTitle: "No Property Enquiries Submitted Yet",
  buyerEmptyDescription:
    "When you contact a verified owner, broker, or developer on any published property page, your enquiry and visit status appear here.",
  buyerStatusHelpCopy:
    "Statuses reflect genuine advertiser updates. A requested site visit becomes confirmed only once approved by the advertiser.",
  ownerHeading: "Owner Property Enquiries & Visits",
  ownerIntro:
    "Respond cleanly to genuine home-seeker enquiries, callback requests, and scheduled property visit requests.",
  ownerEmptyTitle: "No Enquiries Received Yet",
  ownerEmptyDescription:
    "Submitted buyer or tenant enquiries on your published properties appear here automatically with contact preferences.",
  brokerWelcomeHeading: "Brokerage Lead Pipeline & CRM",
  brokerCrmInstructions:
    "Manage inbound buyer leads across Kanban or Table views, assign leads inside your agency, schedule follow-ups, and confirm site visits.",
  brokerEmptyDescription:
    "Genuine enquiries linked to your brokerage or assigned properties appear automatically. Switch filters or share live listings to receive leads.",
  followUpGuidance:
    "All follow-ups use consistent UTC persistence formatted in Asia/Kolkata (IST) for your team.",
  siteVisitHeading: "Site Visit Requests & Coordination",
  siteVisitInstructions:
    "Confirm, propose an alternative time, complete, or record no-shows honestly. Only confirmed visits appear confirmed to buyers.",
  siteVisitConfirmationTemplate:
    "Your site visit request has been confirmed by the advertiser representative. Please carry a valid photo ID if requested by society security.",
  siteVisitCancellationGuidance:
    "Cancelling a site visit immediately updates the buyer notification feed and records the reason on the lead activity stream.",
  statusExplanationCopy:
    "Move leads progressively through New, Contacted, Qualified, Interested, Site Visit Coordinated, Negotiation, and Closed stages.",
  seoTitle: "Enquiry, Visit & CRM Portal Configuration | property25",
  seoDescription:
    "Manage editorial copy across Buyer Enquiries, Owner Enquiries, Site Visits, and Broker CRM.",
};

export const DEFAULT_CRM_PLATFORM_SETTINGS: CrmPlatformSettingsInput = {
  supportedEnquiryTypes: [
    "BUY_ENQUIRY",
    "RENT_ENQUIRY",
    "CALLBACK_REQUEST",
    "SITE_VISIT_REQUEST",
    "BROCHURE_REQUEST",
  ],
  statusLabels: null,
  priorityLabels: null,
  defaultFollowUpHours: 24,
  duplicateWindowMinutes: 30,
  maxEnquiriesPerHourPerIp: 12,
  siteVisitMinLeadHours: 2,
  allowGuestEnquiries: true,
  allowGuestSiteVisits: true,
  allowOwnerFollowUps: true,
  allowContactReveal: true,
  enableEmailNotifications: true,
  enableWhatsappNotifications: false,
  retentionDays: 730,
  consentTextVersion: "v1.0",
  consentTextBody:
    "I authorize the property advertiser and property25 to contact me regarding this property enquiry in accordance with property25 privacy standards.",
};

import { z } from "zod";

export const NOTIFICATION_CATEGORIES = [
  "PROPERTIES",
  "ENQUIRIES",
  "LEADS",
  "AGENCY",
  "SITE_VISITS",
  "FOLLOW_UPS",
  "SAVED_SEARCHES",
  "ACCOUNT",
  "SUPPORT",
  "SYSTEM",
] as const;
export type NotificationCategoryValue = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_CHANNELS = [
  "IN_APP",
  "EMAIL",
  "SMS",
  "WHATSAPP",
] as const;
export type NotificationChannelValue = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_PRIORITIES = [
  "LOW",
  "NORMAL",
  "HIGH",
  "CRITICAL",
] as const;
export type NotificationPriorityValue = (typeof NOTIFICATION_PRIORITIES)[number];

export const ALLOWED_TEMPLATE_VARIABLES = [
  "recipientName",
  "propertyTitle",
  "propertyReference",
  "propertyLocation",
  "leadReference",
  "enquirySenderName",
  "agencyName",
  "roleLabel",
  "siteVisitDate",
  "siteVisitTime",
  "followUpDueDate",
  "supportTicketRef",
  "savedSearchName",
  "matchCount",
  "moderationReason",
  "actionUrl",
] as const;
export type AllowedTemplateVariable = (typeof ALLOWED_TEMPLATE_VARIABLES)[number];

export const NOTIFICATION_EVENT_KEYS = [
  "ACCOUNT_WELCOME",
  "EMAIL_VERIFICATION_SENT",
  "PASSWORD_RESET_REQUESTED",
  "SECURITY_ALERT",
  "PROPERTY_SUBMITTED",
  "PROPERTY_APPROVED",
  "PROPERTY_PUBLISHED",
  "PROPERTY_CHANGES_REQUESTED",
  "PROPERTY_REJECTED",
  "PROPERTY_SUSPENDED",
  "PROPERTY_STATUS_CHANGED",
  "ENQUIRY_RECEIVED",
  "ENQUIRY_ACKNOWLEDGED",
  "CALLBACK_REQUESTED",
  "LEAD_ASSIGNED",
  "LEAD_REASSIGNED",
  "PROPERTY_ASSIGNED",
  "PROPERTY_REASSIGNED",
  "AGENCY_INVITATION",
  "AGENCY_MEMBERSHIP_ACCEPTED",
  "AGENCY_ROLE_CHANGED",
  "SITE_VISIT_REQUESTED",
  "SITE_VISIT_CONFIRMED",
  "SITE_VISIT_RESCHEDULED",
  "SITE_VISIT_CANCELLED",
  "SITE_VISIT_REMINDER",
  "FOLLOW_UP_DUE",
  "FOLLOW_UP_OVERDUE",
  "SAVED_SEARCH_DIGEST",
  "SUPPORT_TICKET_CREATED",
  "SUPPORT_TICKET_REPLY",
  "SUPPORT_TICKET_ESCALATED",
  "VERIFICATION_APPROVED",
  "VERIFICATION_CHANGES_REQUESTED",
  "ADMIN_MODERATION_REQUEST",
  "ADMIN_DELIVERY_FAILURE",
] as const;
export type NotificationEventKey = (typeof NOTIFICATION_EVENT_KEYS)[number];

const UNSAFE_TEMPLATE_MARKUP =
  /<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|style|form|input)\b[^>]*>|on[a-z]+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/gi;

export function sanitizeNotificationText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(UNSAFE_TEMPLATE_MARKUP, "")
    .trim();
}

export function isSafeNotificationActionUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("..")) {
    return !/^\/(javascript|data|vbscript):/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    const appOrigin = process.env.NEXT_PUBLIC_APP_URL
      ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin
      : "http://localhost:3000";
    return parsed.origin === appOrigin || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const notificationCenterQuerySchema = z.object({
  filter: z.enum(["ALL", "UNREAD", "READ", "ARCHIVED"]).default("ALL"),
  category: z.enum(["ALL", ...NOTIFICATION_CATEGORIES]).default("ALL"),
  q: z.string().trim().max(120).optional(),
  dateFrom: z.string().trim().max(40).optional(),
  dateTo: z.string().trim().max(40).optional(),
  page: z.coerce.number().int().min(1).max(200).default(1),
  pageSize: z.coerce.number().int().min(1).max(60).default(20),
});

export const notificationPreferenceUpdateSchema = z
  .object({
    emailEnquiries: z.boolean().optional(),
    emailSavedSearches: z.boolean().optional(),
    productUpdates: z.boolean().optional(),
    securityAlerts: z.literal(true).optional().default(true),
    inAppProperties: z.boolean().optional(),
    emailProperties: z.boolean().optional(),
    smsProperties: z.boolean().optional(),
    whatsappProperties: z.boolean().optional(),
    inAppEnquiriesLeads: z.boolean().optional(),
    smsEnquiriesLeads: z.boolean().optional(),
    whatsappEnquiriesLeads: z.boolean().optional(),
    inAppSiteVisits: z.boolean().optional(),
    emailSiteVisits: z.boolean().optional(),
    smsSiteVisits: z.boolean().optional(),
    whatsappSiteVisits: z.boolean().optional(),
    inAppFollowUps: z.boolean().optional(),
    emailFollowUps: z.boolean().optional(),
    smsFollowUps: z.boolean().optional(),
    whatsappFollowUps: z.boolean().optional(),
    inAppSavedSearches: z.boolean().optional(),
    smsSavedSearches: z.boolean().optional(),
    whatsappSavedSearches: z.boolean().optional(),
    inAppSupport: z.boolean().optional(),
    emailSupport: z.boolean().optional(),
    inAppAgency: z.boolean().optional(),
    emailAgency: z.boolean().optional(),
    digestFrequency: z.enum(["INSTANT", "DAILY", "WEEKLY", "OFF"]).optional(),
    quietHoursEnabled: z.boolean().optional(),
    quietHoursStart: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM 24-hour format.")
      .optional(),
    quietHoursEnd: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM 24-hour format.")
      .optional(),
    timezone: z.string().trim().min(2).max(60).optional(),
    preferredLocale: z.enum(["en-IN", "hi-IN"]).optional(),
    marketingOptIn: z.boolean().optional(),
  })
  .strict();
export type NotificationPreferenceUpdateInput = z.infer<
  typeof notificationPreferenceUpdateSchema
>;

export const notificationTemplateDraftSchema = z
  .object({
    name: z
      .string()
      .trim()
      .transform(sanitizeNotificationText)
      .pipe(z.string().min(2).max(120)),
    subject: z
      .string()
      .trim()
      .transform(sanitizeNotificationText)
      .pipe(z.string().max(180))
      .optional()
      .nullable(),
    heading: z
      .string()
      .trim()
      .transform(sanitizeNotificationText)
      .pipe(z.string().max(180))
      .optional()
      .nullable(),
    bodyTemplate: z
      .string()
      .trim()
      .transform(sanitizeNotificationText)
      .pipe(z.string().min(4).max(4000)),
    ctaLabel: z
      .string()
      .trim()
      .transform(sanitizeNotificationText)
      .pipe(z.string().max(80))
      .optional()
      .nullable(),
    ctaUrlTemplate: z
      .string()
      .trim()
      .max(250)
      .refine(
        (val) =>
          !val ||
          val === "{{actionUrl}}" ||
          (val.startsWith("/") && !val.startsWith("//") && !val.includes("..")),
        "CTA URL template must be {{actionUrl}} or a safe internal path starting with /."
      )
      .optional()
      .nullable(),
    externalTemplateName: z.string().trim().max(120).optional().nullable(),
    externalApprovalStatus: z
      .enum(["LOCAL_ONLY", "PENDING_META_APPROVAL", "APPROVED_EXTERNAL", "REJECTED_EXTERNAL"])
      .optional(),
  })
  .strict();
export type NotificationTemplateDraftInput = z.infer<
  typeof notificationTemplateDraftSchema
>;

export const notificationPlatformSettingsSchema = z
  .object({
    enableInApp: z.boolean(),
    enableEmail: z.boolean(),
    enableSms: z.boolean(),
    enableWhatsapp: z.boolean(),
    activeEmailProvider: z.enum(["BREVO", "RESEND", "DEV_CAPTURE"]),
    activeSmsProvider: z.enum(["MSG91", "TWILIO"]),
    activeWhatsappProvider: z.enum(["META_CLOUD"]),
    siteVisitReminderHoursBefore: z.coerce.number().int().min(1).max(72),
    siteVisitDayOfReminderHourIst: z.coerce.number().int().min(6).max(20),
    followUpReminderMinutesBefore: z.coerce.number().int().min(5).max(1440),
    overdueFollowUpEscalationHours: z.coerce.number().int().min(1).max(168),
    listingExpiryReminderDaysBefore: z.coerce.number().int().min(1).max(30),
    maxOutboxRetries: z.coerce.number().int().min(1).max(10),
    retryBaseDelaySeconds: z.coerce.number().int().min(15).max(3600),
    workerBatchSize: z.coerce.number().int().min(5).max(100),
    workerLeaseSeconds: z.coerce.number().int().min(30).max(900),
    pollingIntervalSeconds: z.coerce.number().int().min(10).max(120),
    retentionDays: z.coerce.number().int().min(30).max(1095),
    blockDemoExternalDelivery: z.boolean(),
  })
  .strict();
export type NotificationPlatformSettingsInput = z.infer<
  typeof notificationPlatformSettingsSchema
>;

export const notificationsCmsConfigSchema = z
  .object({
    centerTitle: z.string().trim().min(2).max(120),
    centerSubtitle: z.string().trim().min(4).max(360),
    emptyStateTitle: z.string().trim().min(2).max(120),
    emptyStateBody: z.string().trim().min(4).max(360),
    preferencesIntro: z.string().trim().min(4).max(500),
    essentialNoticeText: z.string().trim().min(4).max(500),
    emailBrandHeaderTitle: z.string().trim().min(2).max(120),
    emailBrandPrimaryColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/),
    emailBrandFooterText: z.string().trim().min(4).max(500),
    emailSupportHref: z
      .string()
      .trim()
      .refine((v) => v.startsWith("/") && !v.startsWith("//")),
    reminderGuidanceText: z.string().trim().min(4).max(500),
    securityGuidanceText: z.string().trim().min(4).max(500),
  })
  .strict();
export type NotificationsCmsConfigInput = z.infer<typeof notificationsCmsConfigSchema>;

export const DEFAULT_NOTIFICATIONS_CMS_CONFIG: NotificationsCmsConfigInput = {
  centerTitle: "Notification & Communication Center",
  centerSubtitle:
    "Track property approvals, buyer enquiries, lead assignments, site visit confirmations, follow-up reminders, and support updates in one unified inbox.",
  emptyStateTitle: "You're All Caught Up",
  emptyStateBody:
    "When your listings, enquiries, site visits, or saved searches generate activity, real-time notifications will appear here.",
  preferencesIntro:
    "Customize how property25 reaches you across In-App, Email, SMS, and WhatsApp channels. Essential account security and verification notices always remain active.",
  essentialNoticeText:
    "Essential account security, email verification, password reset, and critical moderation notices cannot be disabled under property25 platform safety policy.",
  emailBrandHeaderTitle: "property25",
  emailBrandPrimaryColor: "#1e3a8a",
  emailBrandFooterText:
    "property25 • Verified Indian Real Estate Marketplace. You are receiving this transactional communication based on your account activity.",
  emailSupportHref: "/support",
  reminderGuidanceText:
    "Scheduled site visit and lead follow-up reminders are automatically cancelled or updated whenever an appointment is rescheduled or completed.",
  securityGuidanceText:
    "Never share one-time verification links or password reset URLs. property25 support representatives will never ask for your password.",
};

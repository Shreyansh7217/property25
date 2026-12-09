import type {
  NotificationCategory,
  NotificationChannel,
  NotificationPriority,
  NotificationType,
} from "@/lib/db/types";
import {
  ALLOWED_TEMPLATE_VARIABLES,
  isSafeNotificationActionUrl,
  type AllowedTemplateVariable,
  type NotificationEventKey,
} from "@/validations/notifications";

export interface NotificationEventDefinition {
  eventKey: NotificationEventKey;
  label: string;
  sourceModule:
    | "AUTH"
    | "PROPERTIES"
    | "ENQUIRIES"
    | "CRM"
    | "AGENCY"
    | "SITE_VISITS"
    | "SAVED_SEARCH"
    | "SUPPORT"
    | "VERIFICATION"
    | "ADMIN_SYSTEM";
  category: NotificationCategory;
  legacyType: NotificationType;
  priority: NotificationPriority;
  templateKey: string;
  supportedChannels: readonly NotificationChannel[];
  requiredVariables: readonly AllowedTemplateVariable[];
  isEssentialSecurity: boolean;
}

export const NOTIFICATION_EVENT_REGISTRY: Readonly<
  Record<NotificationEventKey, NotificationEventDefinition>
> = {
  ACCOUNT_WELCOME: {
    eventKey: "ACCOUNT_WELCOME",
    label: "Welcome to property25",
    sourceModule: "AUTH",
    category: "ACCOUNT",
    legacyType: "SYSTEM_ANNOUNCEMENT",
    priority: "NORMAL",
    templateKey: "welcome_email",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName"],
    isEssentialSecurity: true,
  },
  EMAIL_VERIFICATION_SENT: {
    eventKey: "EMAIL_VERIFICATION_SENT",
    label: "Email Verification Requested",
    sourceModule: "AUTH",
    category: "ACCOUNT",
    legacyType: "SECURITY_ALERT",
    priority: "HIGH",
    templateKey: "email_verification",
    supportedChannels: ["EMAIL"],
    requiredVariables: ["recipientName", "actionUrl"],
    isEssentialSecurity: true,
  },
  PASSWORD_RESET_REQUESTED: {
    eventKey: "PASSWORD_RESET_REQUESTED",
    label: "Password Reset Requested",
    sourceModule: "AUTH",
    category: "ACCOUNT",
    legacyType: "SECURITY_ALERT",
    priority: "CRITICAL",
    templateKey: "password_reset",
    supportedChannels: ["EMAIL"],
    requiredVariables: ["recipientName", "actionUrl"],
    isEssentialSecurity: true,
  },
  SECURITY_ALERT: {
    eventKey: "SECURITY_ALERT",
    label: "Important Account Security Alert",
    sourceModule: "AUTH",
    category: "ACCOUNT",
    legacyType: "SECURITY_ALERT",
    priority: "CRITICAL",
    templateKey: "security_alert",
    supportedChannels: ["IN_APP", "EMAIL", "SMS"],
    requiredVariables: ["recipientName"],
    isEssentialSecurity: true,
  },
  PROPERTY_SUBMITTED: {
    eventKey: "PROPERTY_SUBMITTED",
    label: "Property Submitted for Review",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "NORMAL",
    templateKey: "property_submitted",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle", "propertyReference"],
    isEssentialSecurity: false,
  },
  PROPERTY_APPROVED: {
    eventKey: "PROPERTY_APPROVED",
    label: "Property Approved & Published",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "HIGH",
    templateKey: "property_approved",
    supportedChannels: ["IN_APP", "EMAIL", "SMS", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "propertyReference"],
    isEssentialSecurity: false,
  },
  PROPERTY_PUBLISHED: {
    eventKey: "PROPERTY_PUBLISHED",
    label: "Property Live on Marketplace",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "NORMAL",
    templateKey: "property_approved",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle"],
    isEssentialSecurity: false,
  },
  PROPERTY_CHANGES_REQUESTED: {
    eventKey: "PROPERTY_CHANGES_REQUESTED",
    label: "Moderation Changes Requested",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "HIGH",
    templateKey: "property_changes_requested",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle", "moderationReason"],
    isEssentialSecurity: false,
  },
  PROPERTY_REJECTED: {
    eventKey: "PROPERTY_REJECTED",
    label: "Property Submission Rejected",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "HIGH",
    templateKey: "property_rejected",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle", "moderationReason"],
    isEssentialSecurity: false,
  },
  PROPERTY_SUSPENDED: {
    eventKey: "PROPERTY_SUSPENDED",
    label: "Property Listing Paused / Suspended",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "HIGH",
    templateKey: "property_rejected",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle"],
    isEssentialSecurity: false,
  },
  PROPERTY_STATUS_CHANGED: {
    eventKey: "PROPERTY_STATUS_CHANGED",
    label: "Listing Status Updated",
    sourceModule: "PROPERTIES",
    category: "PROPERTIES",
    legacyType: "LISTING_MODERATION",
    priority: "NORMAL",
    templateKey: "property_submitted",
    supportedChannels: ["IN_APP"],
    requiredVariables: ["propertyTitle"],
    isEssentialSecurity: false,
  },
  ENQUIRY_RECEIVED: {
    eventKey: "ENQUIRY_RECEIVED",
    label: "New Property Enquiry Received",
    sourceModule: "ENQUIRIES",
    category: "ENQUIRIES",
    legacyType: "ENQUIRY_RECEIVED",
    priority: "HIGH",
    templateKey: "new_enquiry_received",
    supportedChannels: ["IN_APP", "EMAIL", "SMS", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "enquirySenderName"],
    isEssentialSecurity: false,
  },
  ENQUIRY_ACKNOWLEDGED: {
    eventKey: "ENQUIRY_ACKNOWLEDGED",
    label: "Enquiry Acknowledgement Sent to Buyer",
    sourceModule: "ENQUIRIES",
    category: "ENQUIRIES",
    legacyType: "ENQUIRY_RECEIVED",
    priority: "NORMAL",
    templateKey: "enquiry_acknowledgement",
    supportedChannels: ["IN_APP", "EMAIL", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle"],
    isEssentialSecurity: false,
  },
  CALLBACK_REQUESTED: {
    eventKey: "CALLBACK_REQUESTED",
    label: "Buyer Callback Requested",
    sourceModule: "ENQUIRIES",
    category: "ENQUIRIES",
    legacyType: "ENQUIRY_RECEIVED",
    priority: "HIGH",
    templateKey: "new_enquiry_received",
    supportedChannels: ["IN_APP", "EMAIL", "SMS"],
    requiredVariables: ["recipientName", "propertyTitle", "enquirySenderName"],
    isEssentialSecurity: false,
  },
  LEAD_ASSIGNED: {
    eventKey: "LEAD_ASSIGNED",
    label: "New Lead Assigned to Agent",
    sourceModule: "CRM",
    category: "LEADS",
    legacyType: "LEAD_ASSIGNED",
    priority: "HIGH",
    templateKey: "new_lead_assignment",
    supportedChannels: ["IN_APP", "EMAIL", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "leadReference"],
    isEssentialSecurity: false,
  },
  LEAD_REASSIGNED: {
    eventKey: "LEAD_REASSIGNED",
    label: "Lead Reassigned in Agency",
    sourceModule: "CRM",
    category: "LEADS",
    legacyType: "LEAD_ASSIGNED",
    priority: "NORMAL",
    templateKey: "new_lead_assignment",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle", "leadReference"],
    isEssentialSecurity: false,
  },
  PROPERTY_ASSIGNED: {
    eventKey: "PROPERTY_ASSIGNED",
    label: "Property Assigned to Agent",
    sourceModule: "AGENCY",
    category: "AGENCY",
    legacyType: "AGENCY_UPDATE",
    priority: "NORMAL",
    templateKey: "property_submitted",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle"],
    isEssentialSecurity: false,
  },
  PROPERTY_REASSIGNED: {
    eventKey: "PROPERTY_REASSIGNED",
    label: "Property Assignment Updated",
    sourceModule: "AGENCY",
    category: "AGENCY",
    legacyType: "AGENCY_UPDATE",
    priority: "NORMAL",
    templateKey: "property_submitted",
    supportedChannels: ["IN_APP"],
    requiredVariables: ["recipientName", "propertyTitle"],
    isEssentialSecurity: false,
  },
  AGENCY_INVITATION: {
    eventKey: "AGENCY_INVITATION",
    label: "Agency Team Invitation",
    sourceModule: "AGENCY",
    category: "AGENCY",
    legacyType: "AGENCY_UPDATE",
    priority: "HIGH",
    templateKey: "agency_invitation",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "agencyName", "roleLabel"],
    isEssentialSecurity: false,
  },
  AGENCY_MEMBERSHIP_ACCEPTED: {
    eventKey: "AGENCY_MEMBERSHIP_ACCEPTED",
    label: "Agent Accepted Agency Invitation",
    sourceModule: "AGENCY",
    category: "AGENCY",
    legacyType: "AGENCY_UPDATE",
    priority: "NORMAL",
    templateKey: "agency_invitation",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "agencyName"],
    isEssentialSecurity: false,
  },
  AGENCY_ROLE_CHANGED: {
    eventKey: "AGENCY_ROLE_CHANGED",
    label: "Agency Role Updated",
    sourceModule: "AGENCY",
    category: "AGENCY",
    legacyType: "AGENCY_UPDATE",
    priority: "NORMAL",
    templateKey: "agency_invitation",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "agencyName", "roleLabel"],
    isEssentialSecurity: false,
  },
  SITE_VISIT_REQUESTED: {
    eventKey: "SITE_VISIT_REQUESTED",
    label: "Site Visit Requested",
    sourceModule: "SITE_VISITS",
    category: "SITE_VISITS",
    legacyType: "SITE_VISIT_UPDATE",
    priority: "HIGH",
    templateKey: "site_visit_requested",
    supportedChannels: ["IN_APP", "EMAIL", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "siteVisitDate"],
    isEssentialSecurity: false,
  },
  SITE_VISIT_CONFIRMED: {
    eventKey: "SITE_VISIT_CONFIRMED",
    label: "Site Visit Confirmed",
    sourceModule: "SITE_VISITS",
    category: "SITE_VISITS",
    legacyType: "SITE_VISIT_UPDATE",
    priority: "HIGH",
    templateKey: "site_visit_confirmed",
    supportedChannels: ["IN_APP", "EMAIL", "SMS", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
    isEssentialSecurity: false,
  },
  SITE_VISIT_RESCHEDULED: {
    eventKey: "SITE_VISIT_RESCHEDULED",
    label: "Site Visit Rescheduled",
    sourceModule: "SITE_VISITS",
    category: "SITE_VISITS",
    legacyType: "SITE_VISIT_UPDATE",
    priority: "HIGH",
    templateKey: "site_visit_rescheduled",
    supportedChannels: ["IN_APP", "EMAIL", "SMS", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
    isEssentialSecurity: false,
  },
  SITE_VISIT_CANCELLED: {
    eventKey: "SITE_VISIT_CANCELLED",
    label: "Site Visit Cancelled",
    sourceModule: "SITE_VISITS",
    category: "SITE_VISITS",
    legacyType: "SITE_VISIT_UPDATE",
    priority: "NORMAL",
    templateKey: "site_visit_rescheduled",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle"],
    isEssentialSecurity: false,
  },
  SITE_VISIT_REMINDER: {
    eventKey: "SITE_VISIT_REMINDER",
    label: "Upcoming Site Visit Reminder",
    sourceModule: "SITE_VISITS",
    category: "SITE_VISITS",
    legacyType: "SITE_VISIT_UPDATE",
    priority: "HIGH",
    templateKey: "site_visit_reminder",
    supportedChannels: ["IN_APP", "EMAIL", "SMS", "WHATSAPP"],
    requiredVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
    isEssentialSecurity: false,
  },
  FOLLOW_UP_DUE: {
    eventKey: "FOLLOW_UP_DUE",
    label: "Scheduled Lead Follow-Up Due",
    sourceModule: "CRM",
    category: "FOLLOW_UPS",
    legacyType: "FOLLOW_UP_REMINDER",
    priority: "HIGH",
    templateKey: "followup_reminder",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle", "followUpDueDate"],
    isEssentialSecurity: false,
  },
  FOLLOW_UP_OVERDUE: {
    eventKey: "FOLLOW_UP_OVERDUE",
    label: "Overdue Lead Follow-Up Alert",
    sourceModule: "CRM",
    category: "FOLLOW_UPS",
    legacyType: "FOLLOW_UP_REMINDER",
    priority: "HIGH",
    templateKey: "followup_reminder",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "propertyTitle", "followUpDueDate"],
    isEssentialSecurity: false,
  },
  SAVED_SEARCH_DIGEST: {
    eventKey: "SAVED_SEARCH_DIGEST",
    label: "Saved Search New Property Matches",
    sourceModule: "SAVED_SEARCH",
    category: "SAVED_SEARCHES",
    legacyType: "SAVED_SEARCH_ALERT",
    priority: "NORMAL",
    templateKey: "saved_search_digest",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "savedSearchName", "matchCount"],
    isEssentialSecurity: false,
  },
  SUPPORT_TICKET_CREATED: {
    eventKey: "SUPPORT_TICKET_CREATED",
    label: "Support Ticket Acknowledgement",
    sourceModule: "SUPPORT",
    category: "SUPPORT",
    legacyType: "SUPPORT_UPDATE",
    priority: "NORMAL",
    templateKey: "support_ticket_ack",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "supportTicketRef"],
    isEssentialSecurity: false,
  },
  SUPPORT_TICKET_REPLY: {
    eventKey: "SUPPORT_TICKET_REPLY",
    label: "Support Desk Response",
    sourceModule: "SUPPORT",
    category: "SUPPORT",
    legacyType: "SUPPORT_UPDATE",
    priority: "HIGH",
    templateKey: "support_ticket_reply",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "supportTicketRef"],
    isEssentialSecurity: false,
  },
  SUPPORT_TICKET_ESCALATED: {
    eventKey: "SUPPORT_TICKET_ESCALATED",
    label: "Support Ticket Escalated",
    sourceModule: "SUPPORT",
    category: "SUPPORT",
    legacyType: "SUPPORT_UPDATE",
    priority: "HIGH",
    templateKey: "support_ticket_reply",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "supportTicketRef"],
    isEssentialSecurity: false,
  },
  VERIFICATION_APPROVED: {
    eventKey: "VERIFICATION_APPROVED",
    label: "Business Verification Approved",
    sourceModule: "VERIFICATION",
    category: "ACCOUNT",
    legacyType: "SYSTEM_ANNOUNCEMENT",
    priority: "HIGH",
    templateKey: "property_approved",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName"],
    isEssentialSecurity: false,
  },
  VERIFICATION_CHANGES_REQUESTED: {
    eventKey: "VERIFICATION_CHANGES_REQUESTED",
    label: "Business Verification Changes Requested",
    sourceModule: "VERIFICATION",
    category: "ACCOUNT",
    legacyType: "SYSTEM_ANNOUNCEMENT",
    priority: "HIGH",
    templateKey: "property_changes_requested",
    supportedChannels: ["IN_APP", "EMAIL"],
    requiredVariables: ["recipientName", "moderationReason"],
    isEssentialSecurity: false,
  },
  ADMIN_MODERATION_REQUEST: {
    eventKey: "ADMIN_MODERATION_REQUEST",
    label: "Admin Queue: New Moderation Item",
    sourceModule: "ADMIN_SYSTEM",
    category: "SYSTEM",
    legacyType: "LISTING_MODERATION",
    priority: "NORMAL",
    templateKey: "property_submitted",
    supportedChannels: ["IN_APP"],
    requiredVariables: ["propertyTitle"],
    isEssentialSecurity: false,
  },
  ADMIN_DELIVERY_FAILURE: {
    eventKey: "ADMIN_DELIVERY_FAILURE",
    label: "Admin Alert: Notification Delivery Failure",
    sourceModule: "ADMIN_SYSTEM",
    category: "SYSTEM",
    legacyType: "SYSTEM_ANNOUNCEMENT",
    priority: "CRITICAL",
    templateKey: "security_alert",
    supportedChannels: ["IN_APP"],
    requiredVariables: ["recipientName"],
    isEssentialSecurity: true,
  },
};

export interface DefaultNotificationTemplateSeed {
  templateKey: string;
  channel: NotificationChannel;
  name: string;
  category: NotificationCategory;
  eventKey: NotificationEventKey;
  subject: string;
  heading: string;
  bodyTemplate: string;
  ctaLabel: string;
  ctaUrlTemplate: string;
  supportedVariables: AllowedTemplateVariable[];
  externalTemplateName?: string;
  externalApprovalStatus?: string;
}

/**
 * The 20 canonical communication templates required by Super Prompt 17 Section 13.
 */
export const DEFAULT_NOTIFICATION_TEMPLATES: readonly DefaultNotificationTemplateSeed[] = [
  {
    templateKey: "welcome_email",
    channel: "EMAIL",
    name: "1. Welcome to property25",
    category: "ACCOUNT",
    eventKey: "ACCOUNT_WELCOME",
    subject: "Welcome to property25",
    heading: "Welcome to property25, {{recipientName}}",
    bodyTemplate:
      "Your property25 account is ready. Explore verified residential and commercial listings across India, shortlist properties, and connect with property owners and RERA-registered agencies.",
    ctaLabel: "Open My Dashboard",
    ctaUrlTemplate: "/dashboard",
    supportedVariables: ["recipientName", "actionUrl"],
  },
  {
    templateKey: "email_verification",
    channel: "EMAIL",
    name: "2. Email Verification",
    category: "ACCOUNT",
    eventKey: "EMAIL_VERIFICATION_SENT",
    subject: "Verify your email address — property25",
    heading: "Confirm your property25 email address",
    bodyTemplate:
      "Hello {{recipientName}}, please confirm your email address using the secure verification link below. This link is single-use and expires shortly.",
    ctaLabel: "Verify Email Address",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "actionUrl"],
  },
  {
    templateKey: "password_reset",
    channel: "EMAIL",
    name: "3. Password Reset",
    category: "ACCOUNT",
    eventKey: "PASSWORD_RESET_REQUESTED",
    subject: "Reset your property25 password",
    heading: "Password Reset Request",
    bodyTemplate:
      "Hello {{recipientName}}, a password reset was requested for your property25 account. Use the secure one-time link below to set a new password. If you did not initiate this request, you can safely ignore this email.",
    ctaLabel: "Reset Password",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "actionUrl"],
  },
  {
    templateKey: "property_submitted",
    channel: "EMAIL",
    name: "4. Property Submitted for Review",
    category: "PROPERTIES",
    eventKey: "PROPERTY_SUBMITTED",
    subject: "Property submitted for review: {{propertyTitle}}",
    heading: "Listing Submitted for Quality Review",
    bodyTemplate:
      "Hello {{recipientName}}, your listing \"{{propertyTitle}}\" (Ref: {{propertyReference}}) in {{propertyLocation}} has been submitted to the property25 moderation desk. You will be notified as soon as review completes.",
    ctaLabel: "View My Properties",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyReference",
      "propertyLocation",
      "actionUrl",
    ],
  },
  {
    templateKey: "property_approved",
    channel: "EMAIL",
    name: "5. Property Approved & Published",
    category: "PROPERTIES",
    eventKey: "PROPERTY_APPROVED",
    subject: "Approved & Live: {{propertyTitle}} ({{propertyReference}})",
    heading: "Your Property Listing is Now Live",
    bodyTemplate:
      "Hello {{recipientName}}, great news! Your property \"{{propertyTitle}}\" (Ref: {{propertyReference}}) has been approved and published on property25.",
    ctaLabel: "View Published Listing",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyReference",
      "propertyLocation",
      "actionUrl",
    ],
  },
  {
    templateKey: "property_rejected",
    channel: "EMAIL",
    name: "6. Property Rejected",
    category: "PROPERTIES",
    eventKey: "PROPERTY_REJECTED",
    subject: "Moderation Update: {{propertyTitle}} ({{propertyReference}})",
    heading: "Listing Could Not Be Approved",
    bodyTemplate:
      "Hello {{recipientName}}, your property submission \"{{propertyTitle}}\" (Ref: {{propertyReference}}) was not approved. Moderator feedback: {{moderationReason}}",
    ctaLabel: "Review Moderation Feedback",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyReference",
      "moderationReason",
      "actionUrl",
    ],
  },
  {
    templateKey: "property_changes_requested",
    channel: "EMAIL",
    name: "7. Moderation Changes Requested",
    category: "PROPERTIES",
    eventKey: "PROPERTY_CHANGES_REQUESTED",
    subject: "Action Required: Changes requested for {{propertyTitle}}",
    heading: "Please Update Your Property Listing",
    bodyTemplate:
      "Hello {{recipientName}}, our moderation team reviewed \"{{propertyTitle}}\" (Ref: {{propertyReference}}) and requested the following updates before publication: {{moderationReason}}",
    ctaLabel: "Edit Listing",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyReference",
      "moderationReason",
      "actionUrl",
    ],
  },
  {
    templateKey: "new_enquiry_received",
    channel: "EMAIL",
    name: "8. New Property Enquiry Received",
    category: "ENQUIRIES",
    eventKey: "ENQUIRY_RECEIVED",
    subject: "New Enquiry on {{propertyTitle}} — property25",
    heading: "New Buyer/Tenant Enquiry Received",
    bodyTemplate:
      "Hello {{recipientName}}, {{enquirySenderName}} submitted a verified enquiry for \"{{propertyTitle}}\" ({{propertyLocation}}). Open your Enquiry Inbox to review details and respond.",
    ctaLabel: "Open Enquiry Inbox",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyLocation",
      "enquirySenderName",
      "actionUrl",
    ],
  },
  {
    templateKey: "enquiry_acknowledgement",
    channel: "EMAIL",
    name: "9. Enquiry Acknowledgement (Buyer)",
    category: "ENQUIRIES",
    eventKey: "ENQUIRY_ACKNOWLEDGED",
    subject: "We received your enquiry for {{propertyTitle}}",
    heading: "Your Property Enquiry is Confirmed",
    bodyTemplate:
      "Hello {{recipientName}}, your enquiry for \"{{propertyTitle}}\" ({{propertyLocation}}) has been delivered to the authorized advertiser. You can track status updates or schedule a site visit from your dashboard.",
    ctaLabel: "Track My Enquiries",
    ctaUrlTemplate: "/dashboard/buyer/enquiries",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyLocation",
      "actionUrl",
    ],
  },
  {
    templateKey: "new_lead_assignment",
    channel: "EMAIL",
    name: "10. New Lead Assignment (Broker/Agent)",
    category: "LEADS",
    eventKey: "LEAD_ASSIGNED",
    subject: "Lead Assigned: {{propertyTitle}} ({{leadReference}})",
    heading: "A Property Lead Has Been Assigned to You",
    bodyTemplate:
      "Hello {{recipientName}}, lead {{leadReference}} for \"{{propertyTitle}}\" has been assigned to you in {{agencyName}}. Please review the qualification notes and follow up promptly.",
    ctaLabel: "Open Lead CRM Workspace",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "leadReference",
      "agencyName",
      "actionUrl",
    ],
  },
  {
    templateKey: "agency_invitation",
    channel: "EMAIL",
    name: "11. Agency Team Invitation",
    category: "AGENCY",
    eventKey: "AGENCY_INVITATION",
    subject: "Invitation to join {{agencyName}} on property25",
    heading: "Join {{agencyName}} on property25",
    bodyTemplate:
      "Hello {{recipientName}}, you have been invited to join {{agencyName}} as {{roleLabel}} on property25.",
    ctaLabel: "Review Invitation",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "agencyName", "roleLabel", "actionUrl"],
  },
  {
    templateKey: "site_visit_requested",
    channel: "EMAIL",
    name: "12. Site Visit Requested",
    category: "SITE_VISITS",
    eventKey: "SITE_VISIT_REQUESTED",
    subject: "Site Visit Requested: {{propertyTitle}} on {{siteVisitDate}}",
    heading: "New Site Visit Appointment Request",
    bodyTemplate:
      "Hello {{recipientName}}, a site visit has been requested for \"{{propertyTitle}}\" on {{siteVisitDate}} ({{siteVisitTime}}). Please confirm or propose an alternate time slot.",
    ctaLabel: "Manage Site Visit",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "siteVisitDate",
      "siteVisitTime",
      "actionUrl",
    ],
  },
  {
    templateKey: "site_visit_confirmed",
    channel: "EMAIL",
    name: "13. Site Visit Confirmed",
    category: "SITE_VISITS",
    eventKey: "SITE_VISIT_CONFIRMED",
    subject: "Confirmed: Site Visit for {{propertyTitle}} on {{siteVisitDate}}",
    heading: "Your Site Visit is Confirmed",
    bodyTemplate:
      "Hello {{recipientName}}, your site visit for \"{{propertyTitle}}\" ({{propertyLocation}}) is confirmed for {{siteVisitDate}} at {{siteVisitTime}} IST.",
    ctaLabel: "View Appointment Details",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyLocation",
      "siteVisitDate",
      "siteVisitTime",
      "actionUrl",
    ],
  },
  {
    templateKey: "site_visit_rescheduled",
    channel: "EMAIL",
    name: "14. Site Visit Rescheduled",
    category: "SITE_VISITS",
    eventKey: "SITE_VISIT_RESCHEDULED",
    subject: "Updated Schedule: Site Visit for {{propertyTitle}}",
    heading: "Site Visit Schedule Updated",
    bodyTemplate:
      "Hello {{recipientName}}, the site visit for \"{{propertyTitle}}\" has been updated to {{siteVisitDate}} at {{siteVisitTime}} IST.",
    ctaLabel: "Review Updated Schedule",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "siteVisitDate",
      "siteVisitTime",
      "actionUrl",
    ],
  },
  {
    templateKey: "site_visit_reminder",
    channel: "EMAIL",
    name: "15. Site Visit Reminder",
    category: "SITE_VISITS",
    eventKey: "SITE_VISIT_REMINDER",
    subject: "Reminder: Upcoming Site Visit for {{propertyTitle}} on {{siteVisitDate}}",
    heading: "Upcoming Property Site Visit Reminder",
    bodyTemplate:
      "Hello {{recipientName}}, this is a reminder for your confirmed site visit to \"{{propertyTitle}}\" ({{propertyLocation}}) scheduled on {{siteVisitDate}} at {{siteVisitTime}} IST.",
    ctaLabel: "View Visit Instructions",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "propertyLocation",
      "siteVisitDate",
      "siteVisitTime",
      "actionUrl",
    ],
  },
  {
    templateKey: "followup_reminder",
    channel: "EMAIL",
    name: "16. Lead Follow-Up Reminder",
    category: "FOLLOW_UPS",
    eventKey: "FOLLOW_UP_DUE",
    subject: "Follow-Up Due: {{propertyTitle}} ({{leadReference}})",
    heading: "Scheduled Lead Follow-Up Reminder",
    bodyTemplate:
      "Hello {{recipientName}}, your scheduled follow-up for lead {{leadReference}} on \"{{propertyTitle}}\" is due ({{followUpDueDate}}).",
    ctaLabel: "Open Lead Workspace",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: [
      "recipientName",
      "propertyTitle",
      "leadReference",
      "followUpDueDate",
      "actionUrl",
    ],
  },
  {
    templateKey: "saved_search_digest",
    channel: "EMAIL",
    name: "17. Saved-Search Property Alert Digest",
    category: "SAVED_SEARCHES",
    eventKey: "SAVED_SEARCH_DIGEST",
    subject: "{{matchCount}} new property match(es) for \"{{savedSearchName}}\"",
    heading: "New Listings Matching Your Saved Search",
    bodyTemplate:
      "Hello {{recipientName}}, {{matchCount}} newly published verified listing(s) match your saved search \"{{savedSearchName}}\" on property25.",
    ctaLabel: "View Matching Properties",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "savedSearchName", "matchCount", "actionUrl"],
  },
  {
    templateKey: "support_ticket_ack",
    channel: "EMAIL",
    name: "18. Support Ticket Acknowledgement",
    category: "SUPPORT",
    eventKey: "SUPPORT_TICKET_CREATED",
    subject: "Support Ticket Received ({{supportTicketRef}}) — property25",
    heading: "We Received Your Support Request",
    bodyTemplate:
      "Hello {{recipientName}}, your support request ({{supportTicketRef}}) has been logged with the property25 Support Desk. Our team will respond shortly.",
    ctaLabel: "View Support Ticket",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "supportTicketRef", "actionUrl"],
  },
  {
    templateKey: "support_ticket_reply",
    channel: "EMAIL",
    name: "19. Support Ticket Response",
    category: "SUPPORT",
    eventKey: "SUPPORT_TICKET_REPLY",
    subject: "Update on Support Ticket {{supportTicketRef}} — property25",
    heading: "New Reply on Support Ticket {{supportTicketRef}}",
    bodyTemplate:
      "Hello {{recipientName}}, our support desk has posted an update on your ticket ({{supportTicketRef}}). Open your support workspace to view the response.",
    ctaLabel: "Open Support Thread",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "supportTicketRef", "actionUrl"],
  },
  {
    templateKey: "security_alert",
    channel: "EMAIL",
    name: "20. Important Account Security Alert",
    category: "ACCOUNT",
    eventKey: "SECURITY_ALERT",
    subject: "Security Notice for your property25 Account",
    heading: "Important Account Security Update",
    bodyTemplate:
      "Hello {{recipientName}}, an important security change was recorded on your property25 account. Review your active sessions and security settings immediately if you did not authorize this activity.",
    ctaLabel: "Review Security Settings",
    ctaUrlTemplate: "/dashboard/sessions",
    supportedVariables: ["recipientName", "actionUrl"],
  },
  // WhatsApp & SMS companion templates with explicit external approval status tracking
  {
    templateKey: "site_visit_confirmed",
    channel: "WHATSAPP",
    name: "WhatsApp: Site Visit Confirmed",
    category: "SITE_VISITS",
    eventKey: "SITE_VISIT_CONFIRMED",
    subject: "Site Visit Confirmed",
    heading: "Site Visit Confirmed",
    bodyTemplate:
      "property25: Hello {{recipientName}}, your site visit for {{propertyTitle}} is confirmed on {{siteVisitDate}} at {{siteVisitTime}} IST.",
    ctaLabel: "View Visit",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
    externalTemplateName: "bhumisetu_site_visit_confirmed",
    externalApprovalStatus: "PENDING_META_APPROVAL",
  },
  {
    templateKey: "site_visit_reminder",
    channel: "SMS",
    name: "SMS: Site Visit Reminder (DLT)",
    category: "SITE_VISITS",
    eventKey: "SITE_VISIT_REMINDER",
    subject: "Site Visit Reminder",
    heading: "Site Visit Reminder",
    bodyTemplate:
      "property25 Reminder: Your site visit for {{propertyTitle}} is scheduled on {{siteVisitDate}} at {{siteVisitTime}} IST.",
    ctaLabel: "View",
    ctaUrlTemplate: "{{actionUrl}}",
    supportedVariables: ["recipientName", "propertyTitle", "siteVisitDate", "siteVisitTime"],
    externalTemplateName: "DLT_1007168900001",
    externalApprovalStatus: "LOCAL_ONLY",
  },
];

export function escapeHtmlSafe(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return char;
    }
  });
}

const ALLOWED_VAR_SET = new Set<string>(ALLOWED_TEMPLATE_VARIABLES);

/**
 * Safely interpolates `{{variableName}}` placeholders using only the strict variable registry.
 * Any unknown placeholder is stripped rather than evaluated, preventing template injection.
 */
export function interpolateTemplateSafe(
  templateText: string,
  variables: Record<string, string | number | null | undefined>,
  options?: { escapeHtml?: boolean }
): string {
  return templateText.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, rawKey: string) => {
    if (!ALLOWED_VAR_SET.has(rawKey)) {
      return "";
    }
    const rawVal = variables[rawKey];
    const strVal = rawVal === null || rawVal === undefined ? "" : String(rawVal);
    return options?.escapeHtml ? escapeHtmlSafe(strVal) : strVal;
  });
}

export function renderBrandedNotificationEmail(params: {
  subjectTemplate: string;
  headingTemplate: string;
  bodyTemplate: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  variables: Record<string, string | number | null | undefined>;
  brandHeaderTitle?: string;
  brandPrimaryColor?: string;
  brandFooterText?: string;
}): { subject: string; text: string; html: string; actionUrl: string } {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const rawActionUrl = params.ctaUrl || String(params.variables.actionUrl ?? "/dashboard");
  const safeRelativeOrHttps = isSafeNotificationActionUrl(rawActionUrl)
    ? rawActionUrl
    : "/dashboard";
  const resolvedActionUrl = safeRelativeOrHttps.startsWith("http")
    ? safeRelativeOrHttps
    : `${baseUrl}${safeRelativeOrHttps.startsWith("/") ? "" : "/"}${safeRelativeOrHttps}`;

  const mergedVars = {
    ...params.variables,
    actionUrl: resolvedActionUrl,
  };

  const subject = interpolateTemplateSafe(params.subjectTemplate, mergedVars, {
    escapeHtml: false,
  })
    .replace(/[\r\n]+/g, " ")
    .slice(0, 180);

  const headingPlain = interpolateTemplateSafe(params.headingTemplate, mergedVars, {
    escapeHtml: false,
  });
  const bodyPlain = interpolateTemplateSafe(params.bodyTemplate, mergedVars, {
    escapeHtml: false,
  });

  const headingHtml = interpolateTemplateSafe(params.headingTemplate, mergedVars, {
    escapeHtml: true,
  });
  const bodyHtml = interpolateTemplateSafe(params.bodyTemplate, mergedVars, {
    escapeHtml: true,
  }).replace(/\n/g, "<br/>");

  const ctaLabel = escapeHtmlSafe(params.ctaLabel?.trim() || "View on property25");
  const headerTitle = escapeHtmlSafe(
    params.brandHeaderTitle || "property25"
  );
  const primaryColor = /^#[0-9a-fA-F]{6}$/.test(params.brandPrimaryColor ?? "")
    ? params.brandPrimaryColor!
    : "#14243A";
  const footerText = escapeHtmlSafe(
    params.brandFooterText ||
      "property25 • Real Estate Marketplace. Manage your notification preferences anytime from your account settings."
  );
  const logoImgUrl = `${baseUrl}/branding/icon-192x192.png`;
  const currentYear = new Date().getFullYear();

  const text = `${headingPlain}\n\n${bodyPlain}\n\n${params.ctaLabel || "Open link"}: ${resolvedActionUrl}\n\n---\n${params.brandFooterText || "property25"}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtmlSafe(subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14243A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:22px 28px;background-color:${primaryColor};color:#FFFFFF;">
        <table role="presentation" cellspacing="0" cellpadding="0">
          <tr>
            <td style="vertical-align:middle;padding-right:12px;">
              <img src="${escapeHtmlSafe(logoImgUrl)}" alt="property25" width="32" height="32" style="display:block;border-radius:7px;" />
            </td>
            <td style="vertical-align:middle;">
              <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">${headerTitle}</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#93C5FD;margin-top:2px;">Real Estate Marketplace</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.35;color:#14243A;">${headingHtml}</h1>
        <p style="margin:0 0 24px 0;font-size:14px;line-height:1.65;color:#334155;">${bodyHtml}</p>
        <div style="margin:24px 0;">
          <a href="${escapeHtmlSafe(resolvedActionUrl)}" style="display:inline-block;padding:12px 22px;background-color:#2563EB;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;border-radius:10px;">${ctaLabel}</a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.5;color:#475569;">
        <div>${footerText}</div>
        <div style="margin-top:8px;">
          © ${currentYear} property25. All rights reserved.
          &nbsp;•&nbsp;
          <a href="${escapeHtmlSafe(`${baseUrl}/dashboard/settings/notifications`)}" style="color:#2563EB;text-decoration:underline;">Notification Preferences</a>
          &nbsp;•&nbsp;
          <a href="${escapeHtmlSafe(`${baseUrl}/support`)}" style="color:#2563EB;text-decoration:underline;">Help &amp; Support</a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html, actionUrl: resolvedActionUrl };
}

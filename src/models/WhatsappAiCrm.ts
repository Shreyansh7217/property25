import mongoose, { Schema, type Document, type Model } from "mongoose";

/**
 * property25 — BE-13 Meta WhatsApp Cloud API, Multi-Agent Shared Inbox,
 * Granular Consent, Templates, Versioned Automation Studio, AI Prompt Governance
 * & Durable Outbound Queue MongoDB Models (Phases 06–27, 40–49, 55).
 */

export type WhatsappDeliveryStatus =
  | "QUEUED"
  | "SUBMITTED"
  | "SENT"
  | "DELIVERED"
  | "READ"
  | "FAILED";

export type ConversationAutomationMode =
  | "MANUAL"
  | "AUTOMATED"
  | "HANDOFF_PENDING"
  | "HUMAN_ASSIGNED"
  | "PAUSED";

export type ConsentPurposeType =
  | "CUSTOMER_SERVICE"
  | "REQUESTED_PROPERTY_INFO"
  | "SITE_VISIT_UPDATES"
  | "PROMOTIONAL_MARKETING";

export type MetaTemplateCategory = "UTILITY" | "MARKETING" | "AUTHENTICATION";
export type MetaBillingCategory = "SERVICE" | MetaTemplateCategory;

export interface WhatsappBusinessNumberDoc extends Document {
  configId: string;
  organizationId: string;
  wabaId: string | null;
  phoneNumberId: string;
  displayPhoneNumber: string;
  verifiedBusinessName: string;
  graphApiVersion: string;
  status: "UNCONFIGURED" | "TEST_SANDBOX_ONLY" | "ACTIVE_VERIFIED" | "SUSPENDED";
  monthlyFreeServiceQuota: number; // Meta Oct 1, 2026: 1,000 free service messages/mo/number
  monthlyBudgetCapInr: number;
  currentMonthKey: string; // YYYY-MM
  currentMonthServiceMessagesCount: number;
  currentMonthEstimatedCostInr: number;
  dailySendRateLimit: number;
  aiAutomationEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsappContactDoc extends Document {
  contactId: string;
  organizationId: string;
  waId: string; // E.164 digits without '+'
  e164Phone: string;
  displayName: string;
  linkedUserId: string | null;
  crmLeadId: string | null;
  preferredLanguage: "en" | "hi" | "hinglish";
  isOptedOut: boolean;
  optedOutAt: Date | null;
  optOutReason: string | null;
  qualificationProfile: {
    intent: "BUY" | "RENT" | "LEASE" | null;
    propertyType: string | null;
    preferredCity: string | null;
    preferredLocality: string | null;
    budgetMinInr: number | null;
    budgetMaxInr: number | null;
    bedrooms: number | null;
    areaMinSqft: number | null;
    timeline: string | null;
    siteVisitRequested: boolean;
    sourceNote: "CUSTOMER_STATED" | "INFERRED_NEEDS_CONFIRMATION";
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsappConsentRecordDoc extends Document {
  consentId: string;
  organizationId: string;
  contactId: string;
  channel: "WHATSAPP";
  purpose: ConsentPurposeType;
  status: "GRANTED" | "WITHDRAWN" | "OPTED_OUT";
  consentSource: string;
  consentTextVersion: string;
  grantedAt: Date | null;
  withdrawnAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationInternalNoteSubdoc {
  noteId: string;
  authorUserId: string;
  authorName: string;
  body: string;
  createdAt: Date;
}

export interface ConversationAssignmentHistorySubdoc {
  eventId: string;
  fromAgentUserId: string | null;
  toAgentUserId: string | null;
  actorUserId: string;
  reason: string;
  createdAt: Date;
}

export interface WhatsappConversationDoc extends Document {
  conversationId: string;
  organizationId: string;
  businessNumberConfigId: string;
  phoneNumberId: string;
  contactId: string;
  crmLeadId: string | null;
  associatedPropertyId: string | null;
  associatedProjectId: string | null;
  assignedAgentUserId: string | null;
  status: "OPEN" | "PENDING_CUSTOMER" | "RESOLVED" | "ARCHIVED";
  automationMode: ConversationAutomationMode;
  handoffReason: string | null;
  handoffRequestedAt: Date | null;
  lastCustomerMessageAt: Date | null;
  lastMessagePreview: string | null;
  lastMessageAt: Date | null;
  unreadCount: number;
  sourceAttribution:
    | "WHATSAPP_INBOUND"
    | "WEBSITE_ENQUIRY"
    | "APPROVED_CAMPAIGN"
    | "BROKER_REFERRAL"
    | "PROJECT_ENQUIRY";
  version: number; // Optimistic concurrency control!
  internalNotes: ConversationInternalNoteSubdoc[];
  assignmentHistory: ConversationAssignmentHistorySubdoc[];
  memoryContext: {
    lastIntent: string | null;
    preferredCity: string | null;
    budgetMaxInr: number | null;
    bedrooms: number | null;
    updatedAt: Date | null;
  };
  retentionDeleteAfter: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsappMessageDoc extends Document {
  messageId: string;
  providerMessageId: string | null;
  idempotencyKey: string;
  organizationId: string;
  phoneNumberId: string;
  conversationId: string;
  contactId: string;
  direction: "INBOUND" | "OUTBOUND";
  messageType: "TEXT" | "TEMPLATE" | "IMAGE" | "DOCUMENT" | "INTERACTIVE";
  bodyText: string;
  mediaUrl: string | null;
  mediaMimeType: string | null;
  templateName: string | null;
  billingCategory: MetaBillingCategory | null;
  deliveryStatus: WhatsappDeliveryStatus;
  statusTimeline: Array<{
    status: WhatsappDeliveryStatus;
    timestamp: Date;
    errorCode?: string | null;
  }>;
  errorCode: string | null;
  errorMessage: string | null;
  attribution: "CUSTOMER" | "HUMAN_AGENT" | "AI_ASSISTANT" | "SYSTEM_AUTOMATION";
  actorUserId: string | null;
  estimatedCostInr: number;
  isSimulated: boolean;
  providerTimestamp: Date;
  receivedAt: Date;
  createdAt: Date;
}

export interface WhatsappTemplateDoc extends Document {
  templateId: string;
  organizationId: string;
  providerTemplateName: string;
  languageCode: string;
  category: MetaTemplateCategory;
  approvalStatus:
    | "LOCAL_DRAFT"
    | "SUBMITTED_TO_META"
    | "APPROVED_BY_META"
    | "REJECTED_BY_META"
    | "PAUSED";
  allowedPurpose: ConsentPurposeType;
  bodyTemplate: string;
  parameterNames: string[];
  version: number;
  lastSyncedAt: Date | null;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsappAutomationRuleDoc extends Document {
  ruleId: string;
  organizationId: string;
  name: string;
  triggerEvent:
    | "NEW_INBOUND_MESSAGE"
    | "NEW_PROPERTY_ENQUIRY"
    | "LEAD_ASSIGNED"
    | "FOLLOW_UP_DUE"
    | "SITE_VISIT_REQUESTED"
    | "HUMAN_HANDOFF_REQUESTED"
    | "CUSTOMER_OPTED_OUT";
  conditions: {
    requireOptInPurpose?: ConsentPurposeType | null;
    onlyWithinServiceWindow?: boolean;
    matchKeywords?: string[];
  };
  actions: Array<{
    actionType:
      | "UPDATE_CRM_RECORD"
      | "CREATE_INTERNAL_TASK"
      | "ASSIGN_AGENT"
      | "QUEUE_APPROVED_TEMPLATE"
      | "REQUEST_HUMAN_REVIEW";
    templateId?: string | null;
    targetAgentUserId?: string | null;
    note?: string | null;
  }>;
  publishStatus: "DRAFT" | "REVIEWED" | "PUBLISHED_LOCKED_NO_SEND";
  isEnabled: boolean; // Always false in production until explicit approval
  version: number;
  versions: Array<{
    versionNumber: number;
    snapshotSummary: string;
    editedByUserId: string;
    editedAt: Date;
  }>;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AiAssistantPromptVersionDoc extends Document {
  promptId: string;
  organizationId: string;
  name: string;
  version: number;
  businessContext: string;
  responseStyle: string;
  allowedLanguages: string[];
  handoffTriggers: string[];
  restrictedTopics: string[];
  publishStatus: "DRAFT" | "PUBLISHED_LOCKED";
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WhatsappOutboundQueueDoc extends Document {
  queueId: string;
  idempotencyKey: string;
  organizationId: string;
  conversationId: string;
  contactId: string;
  payload: Record<string, unknown>;
  status:
    | "QUEUED"
    | "PROCESSING"
    | "DISPATCHED_SIMULATED"
    | "FAILED"
    | "DEAD_LETTER"
    | "CANCELLED";
  attemptCount: number;
  maxAttempts: number;
  nextAttemptAt: Date;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const BusinessNumberSchema = new Schema<WhatsappBusinessNumberDoc>(
  {
    configId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    wabaId: { type: String, default: null },
    phoneNumberId: { type: String, required: true, unique: true, index: true },
    displayPhoneNumber: { type: String, required: true },
    verifiedBusinessName: { type: String, required: true },
    graphApiVersion: { type: String, required: true, default: "v22.0" },
    status: {
      type: String,
      enum: ["UNCONFIGURED", "TEST_SANDBOX_ONLY", "ACTIVE_VERIFIED", "SUSPENDED"],
      required: true,
      default: "UNCONFIGURED",
    },
    monthlyFreeServiceQuota: { type: Number, required: true, default: 1000 },
    monthlyBudgetCapInr: { type: Number, required: true, default: 5000 },
    currentMonthKey: { type: String, required: true },
    currentMonthServiceMessagesCount: { type: Number, required: true, default: 0 },
    currentMonthEstimatedCostInr: { type: Number, required: true, default: 0 },
    dailySendRateLimit: { type: Number, required: true, default: 250 },
    aiAutomationEnabled: { type: Boolean, required: true, default: false },
  },
  { collection: "wa_business_numbers", timestamps: true }
);

const ContactSchema = new Schema<WhatsappContactDoc>(
  {
    contactId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    waId: { type: String, required: true },
    e164Phone: { type: String, required: true },
    displayName: { type: String, required: true, trim: true },
    linkedUserId: { type: String, default: null },
    crmLeadId: { type: String, default: null, index: true },
    preferredLanguage: {
      type: String,
      enum: ["en", "hi", "hinglish"],
      required: true,
      default: "en",
    },
    isOptedOut: { type: Boolean, required: true, default: false, index: true },
    optedOutAt: { type: Date, default: null },
    optOutReason: { type: String, default: null },
    qualificationProfile: {
      intent: { type: String, enum: ["BUY", "RENT", "LEASE", null], default: null },
      propertyType: { type: String, default: null },
      preferredCity: { type: String, default: null },
      preferredLocality: { type: String, default: null },
      budgetMinInr: { type: Number, default: null },
      budgetMaxInr: { type: Number, default: null },
      bedrooms: { type: Number, default: null },
      areaMinSqft: { type: Number, default: null },
      timeline: { type: String, default: null },
      siteVisitRequested: { type: Boolean, default: false },
      sourceNote: {
        type: String,
        enum: ["CUSTOMER_STATED", "INFERRED_NEEDS_CONFIRMATION"],
        default: "CUSTOMER_STATED",
      },
    },
  },
  { collection: "wa_contacts", timestamps: true }
);
ContactSchema.index({ organizationId: 1, waId: 1 }, { unique: true });

const ConsentRecordSchema = new Schema<WhatsappConsentRecordDoc>(
  {
    consentId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    contactId: { type: String, required: true, index: true },
    channel: { type: String, enum: ["WHATSAPP"], required: true, default: "WHATSAPP" },
    purpose: {
      type: String,
      enum: [
        "CUSTOMER_SERVICE",
        "REQUESTED_PROPERTY_INFO",
        "SITE_VISIT_UPDATES",
        "PROMOTIONAL_MARKETING",
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ["GRANTED", "WITHDRAWN", "OPTED_OUT"],
      required: true,
    },
    consentSource: { type: String, required: true },
    consentTextVersion: { type: String, required: true },
    grantedAt: { type: Date, default: null },
    withdrawnAt: { type: Date, default: null },
  },
  { collection: "wa_consent_records", timestamps: true }
);
ConsentRecordSchema.index({ organizationId: 1, contactId: 1, purpose: 1 });

const ConversationSchema = new Schema<WhatsappConversationDoc>(
  {
    conversationId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    businessNumberConfigId: { type: String, required: true, index: true },
    phoneNumberId: { type: String, required: true, index: true },
    contactId: { type: String, required: true, index: true },
    crmLeadId: { type: String, default: null, index: true },
    associatedPropertyId: { type: String, default: null },
    associatedProjectId: { type: String, default: null },
    assignedAgentUserId: { type: String, default: null, index: true },
    status: {
      type: String,
      enum: ["OPEN", "PENDING_CUSTOMER", "RESOLVED", "ARCHIVED"],
      required: true,
      default: "OPEN",
      index: true,
    },
    automationMode: {
      type: String,
      enum: ["MANUAL", "AUTOMATED", "HANDOFF_PENDING", "HUMAN_ASSIGNED", "PAUSED"],
      required: true,
      default: "MANUAL",
    },
    handoffReason: { type: String, default: null },
    handoffRequestedAt: { type: Date, default: null },
    lastCustomerMessageAt: { type: Date, default: null },
    lastMessagePreview: { type: String, default: null },
    lastMessageAt: { type: Date, default: null, index: true },
    unreadCount: { type: Number, required: true, default: 0 },
    sourceAttribution: {
      type: String,
      enum: [
        "WHATSAPP_INBOUND",
        "WEBSITE_ENQUIRY",
        "APPROVED_CAMPAIGN",
        "BROKER_REFERRAL",
        "PROJECT_ENQUIRY",
      ],
      required: true,
      default: "WHATSAPP_INBOUND",
    },
    version: { type: Number, required: true, default: 1 },
    internalNotes: {
      type: [
        new Schema(
          {
            noteId: { type: String, required: true },
            authorUserId: { type: String, required: true },
            authorName: { type: String, required: true },
            body: { type: String, required: true },
            createdAt: { type: Date, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    assignmentHistory: {
      type: [
        new Schema(
          {
            eventId: { type: String, required: true },
            fromAgentUserId: { type: String, default: null },
            toAgentUserId: { type: String, default: null },
            actorUserId: { type: String, required: true },
            reason: { type: String, required: true },
            createdAt: { type: Date, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    memoryContext: {
      lastIntent: { type: String, default: null },
      preferredCity: { type: String, default: null },
      budgetMaxInr: { type: Number, default: null },
      bedrooms: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
    retentionDeleteAfter: { type: Date, default: null },
  },
  { collection: "wa_conversations", timestamps: true }
);
ConversationSchema.index({ organizationId: 1, status: 1, lastMessageAt: -1 });
ConversationSchema.index({ organizationId: 1, contactId: 1, phoneNumberId: 1 });

const MessageSchema = new Schema<WhatsappMessageDoc>(
  {
    messageId: { type: String, required: true, unique: true, index: true },
    providerMessageId: { type: String, default: null },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    phoneNumberId: { type: String, required: true },
    conversationId: { type: String, required: true, index: true },
    contactId: { type: String, required: true, index: true },
    direction: { type: String, enum: ["INBOUND", "OUTBOUND"], required: true },
    messageType: {
      type: String,
      enum: ["TEXT", "TEMPLATE", "IMAGE", "DOCUMENT", "INTERACTIVE"],
      required: true,
    },
    bodyText: { type: String, required: true },
    mediaUrl: { type: String, default: null },
    mediaMimeType: { type: String, default: null },
    templateName: { type: String, default: null },
    billingCategory: {
      type: String,
      enum: ["SERVICE", "UTILITY", "MARKETING", "AUTHENTICATION", null],
      default: null,
    },
    deliveryStatus: {
      type: String,
      enum: ["QUEUED", "SUBMITTED", "SENT", "DELIVERED", "READ", "FAILED"],
      required: true,
    },
    statusTimeline: {
      type: [
        new Schema(
          {
            status: { type: String, required: true },
            timestamp: { type: Date, required: true },
            errorCode: { type: String, default: null },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    errorCode: { type: String, default: null },
    errorMessage: { type: String, default: null },
    attribution: {
      type: String,
      enum: ["CUSTOMER", "HUMAN_AGENT", "AI_ASSISTANT", "SYSTEM_AUTOMATION"],
      required: true,
    },
    actorUserId: { type: String, default: null },
    estimatedCostInr: { type: Number, required: true, default: 0 },
    isSimulated: { type: Boolean, required: true, default: false },
    providerTimestamp: { type: Date, required: true },
    receivedAt: { type: Date, required: true },
  },
  {
    collection: "wa_messages",
    timestamps: { createdAt: true, updatedAt: false },
  }
);
MessageSchema.index(
  { organizationId: 1, providerMessageId: 1 },
  { unique: true, partialFilterExpression: { providerMessageId: { $type: "string" } } }
);
MessageSchema.index({ conversationId: 1, createdAt: 1 });

const TemplateSchema = new Schema<WhatsappTemplateDoc>(
  {
    templateId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    providerTemplateName: { type: String, required: true, trim: true },
    languageCode: { type: String, required: true, default: "en" },
    category: {
      type: String,
      enum: ["UTILITY", "MARKETING", "AUTHENTICATION"],
      required: true,
    },
    approvalStatus: {
      type: String,
      enum: [
        "LOCAL_DRAFT",
        "SUBMITTED_TO_META",
        "APPROVED_BY_META",
        "REJECTED_BY_META",
        "PAUSED",
      ],
      required: true,
      default: "LOCAL_DRAFT",
    },
    allowedPurpose: {
      type: String,
      enum: [
        "CUSTOMER_SERVICE",
        "REQUESTED_PROPERTY_INFO",
        "SITE_VISIT_UPDATES",
        "PROMOTIONAL_MARKETING",
      ],
      required: true,
    },
    bodyTemplate: { type: String, required: true },
    parameterNames: { type: [String], default: [] },
    version: { type: Number, required: true, default: 1 },
    lastSyncedAt: { type: Date, default: null },
    createdByUserId: { type: String, required: true },
  },
  { collection: "wa_templates", timestamps: true }
);
TemplateSchema.index(
  { organizationId: 1, providerTemplateName: 1, languageCode: 1 },
  { unique: true }
);

const AutomationRuleSchema = new Schema<WhatsappAutomationRuleDoc>(
  {
    ruleId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    triggerEvent: {
      type: String,
      enum: [
        "NEW_INBOUND_MESSAGE",
        "NEW_PROPERTY_ENQUIRY",
        "LEAD_ASSIGNED",
        "FOLLOW_UP_DUE",
        "SITE_VISIT_REQUESTED",
        "HUMAN_HANDOFF_REQUESTED",
        "CUSTOMER_OPTED_OUT",
      ],
      required: true,
    },
    conditions: { type: Schema.Types.Mixed, default: {} },
    actions: {
      type: [
        new Schema(
          {
            actionType: {
              type: String,
              enum: [
                "UPDATE_CRM_RECORD",
                "CREATE_INTERNAL_TASK",
                "ASSIGN_AGENT",
                "QUEUE_APPROVED_TEMPLATE",
                "REQUEST_HUMAN_REVIEW",
              ],
              required: true,
            },
            templateId: { type: String, default: null },
            targetAgentUserId: { type: String, default: null },
            note: { type: String, default: null },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    publishStatus: {
      type: String,
      enum: ["DRAFT", "REVIEWED", "PUBLISHED_LOCKED_NO_SEND"],
      required: true,
      default: "DRAFT",
    },
    isEnabled: { type: Boolean, required: true, default: false },
    version: { type: Number, required: true, default: 1 },
    versions: {
      type: [
        new Schema(
          {
            versionNumber: { type: Number, required: true },
            snapshotSummary: { type: String, required: true },
            editedByUserId: { type: String, required: true },
            editedAt: { type: Date, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    createdByUserId: { type: String, required: true },
  },
  { collection: "wa_automation_rules", timestamps: true }
);

const PromptVersionSchema = new Schema<AiAssistantPromptVersionDoc>(
  {
    promptId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    version: { type: Number, required: true, default: 1 },
    businessContext: { type: String, required: true },
    responseStyle: { type: String, required: true },
    allowedLanguages: { type: [String], default: ["en", "hi", "hinglish"] },
    handoffTriggers: { type: [String], default: [] },
    restrictedTopics: { type: [String], default: [] },
    publishStatus: {
      type: String,
      enum: ["DRAFT", "PUBLISHED_LOCKED"],
      required: true,
      default: "DRAFT",
    },
    createdByUserId: { type: String, required: true },
  },
  { collection: "ai_assistant_prompts", timestamps: true }
);

const OutboundQueueSchema = new Schema<WhatsappOutboundQueueDoc>(
  {
    queueId: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, required: true, index: true },
    conversationId: { type: String, required: true },
    contactId: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: [
        "QUEUED",
        "PROCESSING",
        "DISPATCHED_SIMULATED",
        "FAILED",
        "DEAD_LETTER",
        "CANCELLED",
      ],
      required: true,
      default: "QUEUED",
      index: true,
    },
    attemptCount: { type: Number, required: true, default: 0 },
    maxAttempts: { type: Number, required: true, default: 3 },
    nextAttemptAt: { type: Date, required: true },
    lastError: { type: String, default: null },
  },
  { collection: "wa_outbound_queue", timestamps: true }
);

export const WhatsappBusinessNumberModel: Model<WhatsappBusinessNumberDoc> =
  (mongoose.models.WhatsappBusinessNumber as Model<WhatsappBusinessNumberDoc>) ||
  mongoose.model<WhatsappBusinessNumberDoc>("WhatsappBusinessNumber", BusinessNumberSchema);

export const WhatsappContactModel: Model<WhatsappContactDoc> =
  (mongoose.models.WhatsappContact as Model<WhatsappContactDoc>) ||
  mongoose.model<WhatsappContactDoc>("WhatsappContact", ContactSchema);

export const WhatsappConsentRecordModel: Model<WhatsappConsentRecordDoc> =
  (mongoose.models.WhatsappConsentRecord as Model<WhatsappConsentRecordDoc>) ||
  mongoose.model<WhatsappConsentRecordDoc>("WhatsappConsentRecord", ConsentRecordSchema);

export const WhatsappConversationModel: Model<WhatsappConversationDoc> =
  (mongoose.models.WhatsappConversation as Model<WhatsappConversationDoc>) ||
  mongoose.model<WhatsappConversationDoc>("WhatsappConversation", ConversationSchema);

export const WhatsappMessageModel: Model<WhatsappMessageDoc> =
  (mongoose.models.WhatsappMessage as Model<WhatsappMessageDoc>) ||
  mongoose.model<WhatsappMessageDoc>("WhatsappMessage", MessageSchema);

export const WhatsappTemplateModel: Model<WhatsappTemplateDoc> =
  (mongoose.models.WhatsappTemplate as Model<WhatsappTemplateDoc>) ||
  mongoose.model<WhatsappTemplateDoc>("WhatsappTemplate", TemplateSchema);

export const WhatsappAutomationRuleModel: Model<WhatsappAutomationRuleDoc> =
  (mongoose.models.WhatsappAutomationRule as Model<WhatsappAutomationRuleDoc>) ||
  mongoose.model<WhatsappAutomationRuleDoc>("WhatsappAutomationRule", AutomationRuleSchema);

export const AiAssistantPromptVersionModel: Model<AiAssistantPromptVersionDoc> =
  (mongoose.models.AiAssistantPromptVersion as Model<AiAssistantPromptVersionDoc>) ||
  mongoose.model<AiAssistantPromptVersionDoc>("AiAssistantPromptVersion", PromptVersionSchema);

export const WhatsappOutboundQueueModel: Model<WhatsappOutboundQueueDoc> =
  (mongoose.models.WhatsappOutboundQueue as Model<WhatsappOutboundQueueDoc>) ||
  mongoose.model<WhatsappOutboundQueueDoc>("WhatsappOutboundQueue", OutboundQueueSchema);

import { z } from "zod";

/**
 * property25 — Strict BE-13 WhatsApp CRM, Shared Inbox,
 * Template Governance, Declarative Automation & AI Assistant Validation Schemas.
 */

const SECRET_PATTERN =
  /(sk-[a-zA-Z0-9]{16,}|AIza[a-zA-Z0-9_-]{20,}|EAA[a-zA-Z0-9]{20,}|rzp_(live|test)_[a-zA-Z0-9]+|-----BEGIN [A-Z ]+PRIVATE KEY-----)/;

export const sendOutboundReplySchema = z
  .object({
    messageType: z.enum(["TEXT", "TEMPLATE"]).default("TEXT"),
    bodyText: z.string().trim().min(1).max(2000).optional(),
    templateId: z.string().trim().min(3).max(120).optional(),
    templateParams: z.array(z.string().trim().max(300)).max(10).default([]),
    expectedVersion: z.number().int().min(1).optional(),
    idempotencyKey: z.string().trim().min(6).max(120).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.messageType === "TEXT" && !val.bodyText) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bodyText"],
        message: "bodyText is required for TEXT replies.",
      });
    }
    if (val.messageType === "TEMPLATE" && !val.templateId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["templateId"],
        message: "templateId is required for TEMPLATE sends.",
      });
    }
  });

export const conversationActionSchema = z
  .object({
    action: z.enum([
      "ASSIGN_AGENT",
      "UNASSIGN_AGENT",
      "TAKEOVER_HUMAN",
      "PAUSE_AUTOMATION",
      "RESUME_AUTOMATION",
      "ADD_INTERNAL_NOTE",
      "UPDATE_STATUS",
      "RECORD_CONSENT",
      "OPT_OUT_CONTACT",
    ]),
    agentUserId: z.string().trim().min(2).max(120).optional().nullable(),
    noteBody: z.string().trim().min(2).max(1500).optional(),
    reason: z.string().trim().min(2).max(300).optional(),
    status: z.enum(["OPEN", "PENDING_CUSTOMER", "RESOLVED", "ARCHIVED"]).optional(),
    consentPurpose: z
      .enum([
        "CUSTOMER_SERVICE",
        "REQUESTED_PROPERTY_INFO",
        "SITE_VISIT_UPDATES",
        "PROMOTIONAL_MARKETING",
      ])
      .optional(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const createTemplateSchema = z
  .object({
    organizationId: z.string().trim().min(2).max(120).optional(),
    providerTemplateName: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,80}$/, "Meta template names must use lowercase letters, digits, and underscores."),
    languageCode: z.string().trim().min(2).max(15).default("en"),
    category: z.enum(["UTILITY", "MARKETING", "AUTHENTICATION"]),
    allowedPurpose: z.enum([
      "CUSTOMER_SERVICE",
      "REQUESTED_PROPERTY_INFO",
      "SITE_VISIT_UPDATES",
      "PROMOTIONAL_MARKETING",
    ]),
    bodyTemplate: z.string().trim().min(10).max(1024),
    parameterNames: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      val.category === "UTILITY" &&
      val.allowedPurpose === "PROMOTIONAL_MARKETING"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["category"],
        message:
          "Meta policy prohibits classifying promotional marketing templates as UTILITY.",
      });
    }
  });

export const createAutomationRuleSchema = z
  .object({
    organizationId: z.string().trim().min(2).max(120).optional(),
    name: z.string().trim().min(3).max(120),
    triggerEvent: z.enum([
      "NEW_INBOUND_MESSAGE",
      "NEW_PROPERTY_ENQUIRY",
      "LEAD_ASSIGNED",
      "FOLLOW_UP_DUE",
      "SITE_VISIT_REQUESTED",
      "HUMAN_HANDOFF_REQUESTED",
      "CUSTOMER_OPTED_OUT",
    ]),
    conditions: z
      .object({
        requireOptInPurpose: z
          .enum([
            "CUSTOMER_SERVICE",
            "REQUESTED_PROPERTY_INFO",
            "SITE_VISIT_UPDATES",
            "PROMOTIONAL_MARKETING",
          ])
          .optional()
          .nullable(),
        onlyWithinServiceWindow: z.boolean().default(true),
        matchKeywords: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
      })
      .strict()
      .default({ onlyWithinServiceWindow: true, matchKeywords: [] }),
    actions: z
      .array(
        z
          .object({
            actionType: z.enum([
              "UPDATE_CRM_RECORD",
              "CREATE_INTERNAL_TASK",
              "ASSIGN_AGENT",
              "QUEUE_APPROVED_TEMPLATE",
              "REQUEST_HUMAN_REVIEW",
            ]),
            templateId: z.string().trim().max(120).optional().nullable(),
            targetAgentUserId: z.string().trim().max(120).optional().nullable(),
            note: z.string().trim().max(300).optional().nullable(),
          })
          .strict()
      )
      .min(1)
      .max(5),
  })
  .strict();

export const createAiPromptSchema = z
  .object({
    organizationId: z.string().trim().min(2).max(120).optional(),
    name: z.string().trim().min(3).max(120),
    businessContext: z.string().trim().min(10).max(2000),
    responseStyle: z.string().trim().min(5).max(800),
    allowedLanguages: z.array(z.enum(["en", "hi", "hinglish"])).min(1).default(["en", "hi", "hinglish"]),
    handoffTriggers: z.array(z.string().trim().min(2).max(120)).max(15).default([]),
    restrictedTopics: z.array(z.string().trim().min(2).max(120)).max(15).default([]),
  })
  .strict()
  .superRefine((val, ctx) => {
    const joined = `${val.businessContext} ${val.responseStyle}`;
    if (SECRET_PATTERN.test(joined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["businessContext"],
        message: "Secrets, API tokens, or private keys must NEVER be stored inside AI prompts.",
      });
    }
  });

export const aiSimulatorRequestSchema = z
  .object({
    customerMessage: z.string().trim().min(1).max(1500),
    conversationId: z.string().trim().max(120).optional().nullable(),
    priorContext: z
      .object({
        preferredCity: z.string().trim().max(80).optional().nullable(),
        intent: z.enum(["BUY", "RENT"]).optional().nullable(),
        budgetMaxInr: z.number().finite().positive().optional().nullable(),
        bedrooms: z.number().int().min(1).max(10).optional().nullable(),
      })
      .strict()
      .optional(),
  })
  .strict();

export type AiSimulatorRequestInput = z.infer<typeof aiSimulatorRequestSchema>;

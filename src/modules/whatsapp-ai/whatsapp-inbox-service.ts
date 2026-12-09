import { randomUUID } from "node:crypto";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  AiAssistantPromptVersionModel,
  WhatsappAutomationRuleModel,
  WhatsappBusinessNumberModel,
  WhatsappConsentRecordModel,
  WhatsappContactModel,
  WhatsappConversationModel,
  WhatsappMessageModel,
  WhatsappOutboundQueueModel,
  WhatsappTemplateModel,
  type MetaBillingCategory,
  type WhatsappDeliveryStatus,
} from "@/models/WhatsappAiCrm";
import {
  WhatsappAiConflictError,
  WhatsappAiNotFoundError,
  WhatsappAiPolicyBlockedError,
  WhatsappAiValidationError,
} from "@/modules/whatsapp-ai/errors";
import {
  detectCustomerOptOutRequest,
  estimateMetaMessageCostInr,
  evaluateCustomerServiceWindow,
  getMetaAiCompliancePolicySummary,
  getMetaAndAiEnvironmentReadiness,
  normalizeIndianE164Contact,
  verifyMetaHubSignature256,
} from "@/modules/whatsapp-ai/meta-policy-and-pricing";
import {
  assertWhatsappAiAdminAccess,
  assertWhatsappAiAgentAuthenticated,
  assertWhatsappAiModuleEnabled,
  isBulkBroadcastCampaignEnabled,
  isLiveAiChatbotProductionEnabled,
  isLiveWhatsappDispatchEnabled,
} from "@/modules/whatsapp-ai/rollout-gate";
import {
  conversationActionSchema,
  createAiPromptSchema,
  createAutomationRuleSchema,
  createTemplateSchema,
  sendOutboundReplySchema,
} from "@/validations/whatsapp-ai";

/**
 * property25 — BE-13 Multi-Agent WhatsApp Shared Inbox, Meta Webhook Pipeline,
 * CRM Lead Sync, Consent/Opt-Out Governance, Optimistic Concurrency, Human Handoff,
 * Versioned Automation & Prompt Studio Service Layer (Phases 06–27, 37–56).
 */

const DELIVERY_STATUS_RANK: Record<WhatsappDeliveryStatus, number> = {
  QUEUED: 0,
  SUBMITTED: 1,
  SENT: 2,
  DELIVERED: 3,
  READ: 4,
  FAILED: 5,
};

function currentUtcMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Resolves server-authoritative Organization IDs for an authenticated agent/broker.
 * Never trusts frontend-supplied `organizationId` without active membership verification!
 */
export async function resolveActorAuthorizedOrganizationIds(
  actor: AuthorizationActor
): Promise<{ isSuperAdmin: boolean; organizationIds: string[] }> {
  const userId = assertWhatsappAiAgentAuthenticated(actor);
  if (actor.roles.includes("SUPER_ADMIN")) {
    return { isSuperAdmin: true, organizationIds: [] };
  }

  const orgIds = new Set<string>(
    actor.organizations.filter((o) => o.isActive).map((o) => o.organizationId)
  );

  if (isDatabaseConfigured()) {
    const memberships = await prisma.organizationMembership.findMany({
      where: { userId, status: "ACTIVE" },
      select: { organizationId: true },
    });
    for (const m of memberships) orgIds.add(m.organizationId);
  }

  return { isSuperAdmin: false, organizationIds: Array.from(orgIds) };
}

async function resolveConversationWithOrgIsolation(
  actor: AuthorizationActor,
  conversationId: string
) {
  const scope = await resolveActorAuthorizedOrganizationIds(actor);
  await connectToMongoDB();

  const conversation = await WhatsappConversationModel.findOne({ conversationId });
  if (!conversation) {
    throw new WhatsappAiNotFoundError("Conversation was not found.");
  }

  if (
    !scope.isSuperAdmin &&
    !scope.organizationIds.includes(conversation.organizationId)
  ) {
    throw new AuthorizationError(
      "Cross-organization access denied: conversation belongs to a different organization.",
      403,
      "FORBIDDEN"
    );
  }

  return { conversation, scope };
}

/**
 * Phase 08, 09, 12, 13, 19 & 26 — Signed Meta Cloud API Inbound & Status Webhook Processor.
 * - Requires raw-body `X-Hub-Signature-256` HMAC verification.
 * - Deduplicates repeated webhooks strictly by `(organizationId, providerMessageId)`.
 * - Enforces monotonic status transitions (never regresses `READ` back to `SENT`).
 * - Immediately enforces STOP opt-outs.
 * - Syncs CRM lead idempotently without ever sending autonomous replies when disabled.
 */
export async function processMetaWhatsappWebhookEvent(input: {
  rawBody: string;
  signatureHeader: string | null;
  secretOverride?: string | null;
}) {
  assertWhatsappAiModuleEnabled("Meta WhatsApp Webhook Pipeline");
  await connectToMongoDB();

  const sigOk = verifyMetaHubSignature256(
    input.rawBody,
    input.signatureHeader,
    input.secretOverride
  );
  if (!sigOk) {
    throw new AuthorizationError(
      "Invalid Meta X-Hub-Signature-256 webhook signature.",
      401,
      "UNAUTHENTICATED"
    );
  }

  let parsedPayload: {
    entry?: Array<{
      changes?: Array<{
        value?: {
          metadata?: { phone_number_id?: string; display_phone_number?: string };
          contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
          messages?: Array<{
            id?: string;
            from?: string;
            timestamp?: string;
            type?: string;
            text?: { body?: string };
          }>;
          statuses?: Array<{
            id?: string;
            status?: string;
            timestamp?: string;
            errors?: Array<{ code?: number; title?: string }>;
          }>;
        };
      }>;
    }>;
  };
  try {
    parsedPayload = JSON.parse(input.rawBody);
  } catch {
    throw new WhatsappAiValidationError("Invalid JSON webhook payload.");
  }

  let inboundProcessed = 0;
  let duplicateMessagesSkipped = 0;
  let statusUpdatesProcessed = 0;
  let optOutsRecorded = 0;
  let unknownNumberIgnored = 0;

  for (const entry of parsedPayload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      const phoneNumberId = value?.metadata?.phone_number_id;
      if (!phoneNumberId) continue;

      const bizConfig = await WhatsappBusinessNumberModel.findOne({
        phoneNumberId,
        status: { $ne: "SUSPENDED" },
      });
      if (!bizConfig) {
        unknownNumberIgnored += 1;
        continue;
      }

      // 1. Process Inbound Messages
      for (const msg of value?.messages ?? []) {
        if (!msg.id || !msg.from) continue;

        const existingMsg = await WhatsappMessageModel.findOne({
          organizationId: bizConfig.organizationId,
          providerMessageId: msg.id,
        }).lean();
        if (existingMsg) {
          duplicateMessagesSkipped += 1;
          continue;
        }

        const norm = normalizeIndianE164Contact(msg.from);
        const profileName =
          value?.contacts?.find((c) => c.wa_id === msg.from)?.profile?.name ||
          `WhatsApp ${norm.e164Phone.slice(-4)}`;
        const bodyText = msg.text?.body?.trim() || `[${msg.type || "UNSUPPORTED"} message]`;
        const providerTs = msg.timestamp
          ? new Date(Number(msg.timestamp) * 1000)
          : new Date();
        const isOptOut = detectCustomerOptOutRequest(bodyText);

        // Organization-scoped contact resolution (never merges across orgs!)
        let contact = await WhatsappContactModel.findOne({
          organizationId: bizConfig.organizationId,
          waId: norm.waId,
        });
        if (!contact) {
          contact = await WhatsappContactModel.create({
            contactId: `wac_${randomUUID()}`,
            organizationId: bizConfig.organizationId,
            waId: norm.waId,
            e164Phone: norm.e164Phone,
            displayName: profileName,
            linkedUserId: null,
            crmLeadId: null,
            preferredLanguage: "en",
            isOptedOut: isOptOut,
            optedOutAt: isOptOut ? new Date() : null,
            optOutReason: isOptOut ? "Customer sent STOP/opt-out via WhatsApp." : null,
          });
        } else if (isOptOut && !contact.isOptedOut) {
          contact.isOptedOut = true;
          contact.optedOutAt = new Date();
          contact.optOutReason = "Customer sent STOP/opt-out via WhatsApp.";
          await contact.save();
        }

        if (isOptOut) {
          optOutsRecorded += 1;
          await WhatsappConsentRecordModel.create({
            consentId: `wcon_${randomUUID()}`,
            organizationId: bizConfig.organizationId,
            contactId: contact.contactId,
            channel: "WHATSAPP",
            purpose: "PROMOTIONAL_MARKETING",
            status: "OPTED_OUT",
            consentSource: "WHATSAPP_INBOUND_STOP",
            consentTextVersion: "META-OPT-OUT-V1",
            grantedAt: null,
            withdrawnAt: new Date(),
          });
        } else {
          // Record customer-initiated service interaction consent ONLY (never promotional!)
          const existingSvc = await WhatsappConsentRecordModel.findOne({
            organizationId: bizConfig.organizationId,
            contactId: contact.contactId,
            purpose: "CUSTOMER_SERVICE",
            status: "GRANTED",
          }).lean();
          if (!existingSvc) {
            await WhatsappConsentRecordModel.create({
              consentId: `wcon_${randomUUID()}`,
              organizationId: bizConfig.organizationId,
              contactId: contact.contactId,
              channel: "WHATSAPP",
              purpose: "CUSTOMER_SERVICE",
              status: "GRANTED",
              consentSource: "CUSTOMER_INITIATED_WHATSAPP",
              consentTextVersion: "META-24H-SERVICE-V1",
              grantedAt: providerTs,
              withdrawnAt: null,
            });
          }
        }

        // Reuse existing conversation or create new scoped to (org, contact, businessNumber)
        let conv = await WhatsappConversationModel.findOne({
          organizationId: bizConfig.organizationId,
          contactId: contact.contactId,
          phoneNumberId: bizConfig.phoneNumberId,
          status: { $ne: "ARCHIVED" },
        });

        if (!conv) {
          conv = await WhatsappConversationModel.create({
            conversationId: `wconv_${randomUUID()}`,
            organizationId: bizConfig.organizationId,
            businessNumberConfigId: bizConfig.configId,
            phoneNumberId: bizConfig.phoneNumberId,
            contactId: contact.contactId,
            crmLeadId: contact.crmLeadId ?? null,
            associatedPropertyId: null,
            associatedProjectId: null,
            assignedAgentUserId: null,
            status: "OPEN",
            automationMode: "MANUAL", // Never auto-sends AI replies until approved!
            lastCustomerMessageAt: providerTs,
            lastMessagePreview: bodyText.slice(0, 140),
            lastMessageAt: providerTs,
            unreadCount: 1,
            sourceAttribution: "WHATSAPP_INBOUND",
            version: 1,
          });
        } else {
          conv.lastCustomerMessageAt = providerTs;
          conv.lastMessagePreview = bodyText.slice(0, 140);
          conv.lastMessageAt = providerTs;
          conv.unreadCount += 1;
          conv.status = "OPEN";
          conv.version += 1;
          await conv.save();
        }

        await WhatsappMessageModel.create({
          messageId: `wmsg_${randomUUID()}`,
          providerMessageId: msg.id,
          idempotencyKey: `IN|${bizConfig.organizationId}|${msg.id}`,
          organizationId: bizConfig.organizationId,
          phoneNumberId: bizConfig.phoneNumberId,
          conversationId: conv.conversationId,
          contactId: contact.contactId,
          direction: "INBOUND",
          messageType: msg.type === "image" ? "IMAGE" : msg.type === "document" ? "DOCUMENT" : "TEXT",
          bodyText,
          mediaUrl: null,
          mediaMimeType: null,
          templateName: null,
          billingCategory: null, // Inbound user-initiated messages are 100% free!
          deliveryStatus: "DELIVERED",
          statusTimeline: [{ status: "DELIVERED", timestamp: providerTs }],
          errorCode: null,
          errorMessage: null,
          attribution: "CUSTOMER",
          actorUserId: null,
          estimatedCostInr: 0,
          isSimulated: bizConfig.status === "TEST_SANDBOX_ONLY",
          providerTimestamp: providerTs,
          receivedAt: new Date(),
        });

        inboundProcessed += 1;
      }

      // 2. Process Monotonic Delivery Status Callbacks (SENT -> DELIVERED -> READ / FAILED)
      for (const st of value?.statuses ?? []) {
        if (!st.id || !st.status) continue;
        const normalizedStatus = st.status.toUpperCase() as WhatsappDeliveryStatus;
        if (!(normalizedStatus in DELIVERY_STATUS_RANK)) continue;

        const targetMsg = await WhatsappMessageModel.findOne({
          organizationId: bizConfig.organizationId,
          providerMessageId: st.id,
        });
        if (!targetMsg) continue;

        const currentRank = DELIVERY_STATUS_RANK[targetMsg.deliveryStatus] ?? 0;
        const nextRank = DELIVERY_STATUS_RANK[normalizedStatus];
        // Ignore duplicate or out-of-order regressive statuses!
        if (nextRank <= currentRank) continue;

        const ts = st.timestamp ? new Date(Number(st.timestamp) * 1000) : new Date();
        targetMsg.deliveryStatus = normalizedStatus;
        targetMsg.statusTimeline.push({
          status: normalizedStatus,
          timestamp: ts,
          errorCode: st.errors?.[0]?.code ? String(st.errors[0].code) : null,
        });
        if (normalizedStatus === "FAILED" && st.errors?.[0]) {
          targetMsg.errorCode = String(st.errors[0].code ?? "META_ERR");
          targetMsg.errorMessage = st.errors[0].title ?? "Provider delivery failed.";
        }
        await targetMsg.save();
        statusUpdatesProcessed += 1;
      }
    }
  }

  return {
    ok: true,
    inboundProcessed,
    duplicateMessagesSkipped,
    statusUpdatesProcessed,
    optOutsRecorded,
    unknownNumberIgnored,
    autonomousReplySent: false,
  };
}

/**
 * Phase 14, 15, 16, 19, 23 & 47 — Authorized Multi-Agent Outbound Reply Service.
 * Enforces: Org isolation, Optimistic locking, Opt-out suppression, 24h Window,
 * Approved Template check, Monthly Cost Budget fail-safe, and Simulated-Only mode!
 */
export async function sendAuthorizedOutboundReply(
  actor: AuthorizationActor,
  conversationId: string,
  rawBody: unknown
) {
  const { conversation } = await resolveConversationWithOrgIsolation(
    actor,
    conversationId
  );
  const parsed = sendOutboundReplySchema.parse(rawBody);

  // Optimistic locking check against concurrent agent/bot collisions!
  if (
    parsed.expectedVersion !== undefined &&
    parsed.expectedVersion !== conversation.version
  ) {
    throw new WhatsappAiConflictError(
      `Concurrent conversation update detected (expected v${parsed.expectedVersion}, current v${conversation.version}). Refresh inbox before sending.`
    );
  }

  const [contact, bizConfig] = await Promise.all([
    WhatsappContactModel.findOne({ contactId: conversation.contactId }),
    WhatsappBusinessNumberModel.findOne({
      configId: conversation.businessNumberConfigId,
    }),
  ]);
  if (!contact || !bizConfig) {
    throw new WhatsappAiNotFoundError("Conversation contact or business number missing.");
  }

  // Idempotency guard
  const idemKey =
    parsed.idempotencyKey ||
    `OUT|${conversation.conversationId}|${actor.userId}|${randomUUID()}`;
  const dup = await WhatsappMessageModel.findOne({ idempotencyKey: idemKey }).lean();
  if (dup) {
    return { duplicateSkipped: true, message: dup };
  }

  // Phase 19 — Opt-out suppression check
  if (contact.isOptedOut) {
    throw new WhatsappAiPolicyBlockedError(
      "CONTACT_OPTED_OUT",
      "Recipient has opted out of WhatsApp communications. Outbound messaging is suppressed."
    );
  }

  const windowStatus = evaluateCustomerServiceWindow(
    conversation.lastCustomerMessageAt
  );
  let billingCategory: MetaBillingCategory = "SERVICE";
  let resolvedBody = parsed.bodyText || "";
  let templateName: string | null = null;

  if (parsed.messageType === "TEXT") {
    if (!windowStatus.isOpen) {
      throw new WhatsappAiPolicyBlockedError(
        "MESSAGING_WINDOW_CLOSED",
        "The 24-hour Meta customer service window is closed. Free-form replies are blocked — select an APPROVED_BY_META template instead."
      );
    }
    billingCategory = "SERVICE";
  } else {
    const template = await WhatsappTemplateModel.findOne({
      templateId: parsed.templateId,
      organizationId: conversation.organizationId,
    }).lean();
    if (!template) {
      throw new WhatsappAiNotFoundError("Requested WhatsApp template was not found.");
    }
    if (template.approvalStatus !== "APPROVED_BY_META") {
      throw new WhatsappAiPolicyBlockedError(
        "TEMPLATE_NOT_APPROVED",
        `Template '${template.providerTemplateName}' status is '${template.approvalStatus}'. Only APPROVED_BY_META templates may be sent.`
      );
    }
    // Marketing templates require explicit PROMOTIONAL_MARKETING opt-in!
    if (template.category === "MARKETING") {
      const marketingConsent = await WhatsappConsentRecordModel.findOne({
        organizationId: conversation.organizationId,
        contactId: contact.contactId,
        purpose: "PROMOTIONAL_MARKETING",
        status: "GRANTED",
      }).lean();
      if (!marketingConsent) {
        throw new WhatsappAiPolicyBlockedError(
          "MARKETING_CONSENT_REQUIRED",
          "Cannot send a MARKETING template without verified explicit PROMOTIONAL_MARKETING consent."
        );
      }
    }
    billingCategory = template.category;
    templateName = template.providerTemplateName;
    resolvedBody = template.bodyTemplate;
  }

  // Phase 47 — Monthly Budget Cap Fail-Safe (Meta Oct 1, 2026 per-message rules!)
  const monthKey = currentUtcMonthKey();
  if (bizConfig.currentMonthKey !== monthKey) {
    bizConfig.currentMonthKey = monthKey;
    bizConfig.currentMonthServiceMessagesCount = 0;
    bizConfig.currentMonthEstimatedCostInr = 0;
  }

  const costEval = estimateMetaMessageCostInr({
    billingCategory,
    currentMonthServiceCount: bizConfig.currentMonthServiceMessagesCount,
    monthlyFreeServiceQuota: bizConfig.monthlyFreeServiceQuota,
  });

  if (
    bizConfig.currentMonthEstimatedCostInr + costEval.estimatedCostInr >
    bizConfig.monthlyBudgetCapInr
  ) {
    throw new WhatsappAiPolicyBlockedError(
      "BUDGET_CAP_EXCEEDED",
      `Monthly WhatsApp cost cap (₹${bizConfig.monthlyBudgetCapInr}) would be exceeded. Sending halted by fail-safe.`
    );
  }

  // Hard-locked in BE-13: ZERO live Meta Cloud API calls! Record cleanly as SIMULATED SUBMITTED
  const isSimulated = !isLiveWhatsappDispatchEnabled();
  const providerMessageId = `wamid.sim_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
  const now = new Date();

  const message = await WhatsappMessageModel.create({
    messageId: `wmsg_${randomUUID()}`,
    providerMessageId,
    idempotencyKey: idemKey,
    organizationId: conversation.organizationId,
    phoneNumberId: conversation.phoneNumberId,
    conversationId: conversation.conversationId,
    contactId: contact.contactId,
    direction: "OUTBOUND",
    messageType: parsed.messageType,
    bodyText: resolvedBody,
    mediaUrl: null,
    mediaMimeType: null,
    templateName,
    billingCategory,
    deliveryStatus: "SUBMITTED", // NEVER falsely mark DELIVERED or READ without provider callback!
    statusTimeline: [{ status: "SUBMITTED", timestamp: now }],
    errorCode: null,
    errorMessage: null,
    attribution: "HUMAN_AGENT",
    actorUserId: actor.userId!,
    estimatedCostInr: costEval.estimatedCostInr,
    isSimulated,
    providerTimestamp: now,
    receivedAt: now,
  });

  // Update conversation atomically — human reply pauses automated bot!
  conversation.lastMessagePreview = resolvedBody.slice(0, 140);
  conversation.lastMessageAt = now;
  conversation.unreadCount = 0;
  conversation.automationMode = "HUMAN_ASSIGNED";
  conversation.assignedAgentUserId =
    conversation.assignedAgentUserId || actor.userId!;
  conversation.version += 1;
  await conversation.save();

  if (billingCategory === "SERVICE") {
    bizConfig.currentMonthServiceMessagesCount += 1;
  }
  bizConfig.currentMonthEstimatedCostInr = Number(
    (bizConfig.currentMonthEstimatedCostInr + costEval.estimatedCostInr).toFixed(4)
  );
  await bizConfig.save();

  return {
    duplicateSkipped: false,
    isSimulated,
    costEstimate: costEval,
    message: message.toObject(),
    conversationVersion: conversation.version,
  };
}

/**
 * Phase 22, 23, 37 & 38 — Agent Assignment, Atomic Human Takeover, Authorized Resume & Internal Notes.
 */
export async function mutateConversationAction(
  actor: AuthorizationActor,
  conversationId: string,
  rawBody: unknown
) {
  const { conversation, scope } = await resolveConversationWithOrgIsolation(
    actor,
    conversationId
  );
  const parsed = conversationActionSchema.parse(rawBody);

  if (
    parsed.expectedVersion !== undefined &&
    parsed.expectedVersion !== conversation.version
  ) {
    throw new WhatsappAiConflictError(
      `Optimistic concurrency conflict (expected v${parsed.expectedVersion}, actual v${conversation.version}).`
    );
  }

  const now = new Date();
  if (parsed.action === "ASSIGN_AGENT") {
    if (!parsed.agentUserId) {
      throw new WhatsappAiValidationError("agentUserId is required for ASSIGN_AGENT.");
    }
    // Verify target agent belongs to the SAME organization (never cross-org assignment!)
    if (isDatabaseConfigured() && !scope.isSuperAdmin) {
      const targetMember = await prisma.organizationMembership.findFirst({
        where: {
          organizationId: conversation.organizationId,
          userId: parsed.agentUserId,
          status: "ACTIVE",
        },
        select: { id: true },
      });
      if (!targetMember) {
        throw new AuthorizationError(
          "Cannot assign conversation to a user outside this organization.",
          403,
          "FORBIDDEN"
        );
      }
    }
    const prev = conversation.assignedAgentUserId;
    conversation.assignedAgentUserId = parsed.agentUserId;
    conversation.automationMode = "HUMAN_ASSIGNED";
    conversation.assignmentHistory.push({
      eventId: `asg_${randomUUID()}`,
      fromAgentUserId: prev,
      toAgentUserId: parsed.agentUserId,
      actorUserId: actor.userId!,
      reason: parsed.reason || "Assigned in shared inbox.",
      createdAt: now,
    });
  } else if (parsed.action === "UNASSIGN_AGENT") {
    const prev = conversation.assignedAgentUserId;
    conversation.assignedAgentUserId = null;
    conversation.assignmentHistory.push({
      eventId: `asg_${randomUUID()}`,
      fromAgentUserId: prev,
      toAgentUserId: null,
      actorUserId: actor.userId!,
      reason: parsed.reason || "Unassigned.",
      createdAt: now,
    });
  } else if (parsed.action === "TAKEOVER_HUMAN") {
    conversation.automationMode = "HUMAN_ASSIGNED";
    conversation.assignedAgentUserId = actor.userId!;
    conversation.handoffReason = parsed.reason || "Explicit human agent takeover.";
    conversation.handoffRequestedAt = now;
  } else if (parsed.action === "PAUSE_AUTOMATION") {
    conversation.automationMode = "PAUSED";
  } else if (parsed.action === "RESUME_AUTOMATION") {
    conversation.automationMode = "AUTOMATED";
    conversation.handoffReason = null;
  } else if (parsed.action === "ADD_INTERNAL_NOTE") {
    if (!parsed.noteBody) {
      throw new WhatsappAiValidationError("noteBody is required.");
    }
    conversation.internalNotes.push({
      noteId: `note_${randomUUID()}`,
      authorUserId: actor.userId!,
      authorName: actor.userId!,
      body: parsed.noteBody,
      createdAt: now,
    });
  } else if (parsed.action === "UPDATE_STATUS") {
    if (!parsed.status) throw new WhatsappAiValidationError("status is required.");
    conversation.status = parsed.status;
  } else if (parsed.action === "OPT_OUT_CONTACT") {
    await WhatsappContactModel.updateOne(
      { contactId: conversation.contactId },
      {
        $set: {
          isOptedOut: true,
          optedOutAt: now,
          optOutReason: parsed.reason || "Manual agent opt-out suppression.",
        },
      }
    );
    conversation.automationMode = "PAUSED";
  }

  conversation.version += 1;
  await conversation.save();
  return conversation.toObject();
}

export async function listAuthorizedInboxConversations(actor: AuthorizationActor) {
  const scope = await resolveActorAuthorizedOrganizationIds(actor);
  await connectToMongoDB();

  const filter = scope.isSuperAdmin
    ? {}
    : { organizationId: { $in: scope.organizationIds } };

  const conversations = await WhatsappConversationModel.find(filter)
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .lean();

  const contactIds = conversations.map((c) => c.contactId);
  const contacts = await WhatsappContactModel.find({
    contactId: { $in: contactIds },
  }).lean();
  const contactMap = new Map(contacts.map((c) => [c.contactId, c]));

  return conversations.map((c) => ({
    ...c,
    contact: contactMap.get(c.contactId) ?? null,
    windowStatus: evaluateCustomerServiceWindow(c.lastCustomerMessageAt),
  }));
}

export async function getAuthorizedConversationThread(
  actor: AuthorizationActor,
  conversationId: string
) {
  const { conversation } = await resolveConversationWithOrgIsolation(
    actor,
    conversationId
  );
  const [contact, messages, templates] = await Promise.all([
    WhatsappContactModel.findOne({ contactId: conversation.contactId }).lean(),
    WhatsappMessageModel.find({ conversationId })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean(),
    WhatsappTemplateModel.find({
      organizationId: conversation.organizationId,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  return {
    conversation: conversation.toObject(),
    contact,
    windowStatus: evaluateCustomerServiceWindow(conversation.lastCustomerMessageAt),
    messages,
    templates,
  };
}

/**
 * Phase 16, 41, 42 & 43 — Templates, Versioned Automation Studio & Prompt Governance.
 */
export async function createWhatsappTemplateDraft(
  actor: AuthorizationActor,
  rawBody: unknown
) {
  const adminId = assertWhatsappAiAdminAccess(actor, "WhatsApp Template Registry");
  await connectToMongoDB();
  const parsed = createTemplateSchema.parse(rawBody);
  const doc = await WhatsappTemplateModel.create({
    templateId: `wtpl_${randomUUID()}`,
    organizationId: parsed.organizationId || "org_default_lsf",
    providerTemplateName: parsed.providerTemplateName,
    languageCode: parsed.languageCode,
    category: parsed.category,
    approvalStatus: "LOCAL_DRAFT", // Locally saved templates are NEVER auto-approved by Meta!
    allowedPurpose: parsed.allowedPurpose,
    bodyTemplate: parsed.bodyTemplate,
    parameterNames: parsed.parameterNames,
    version: 1,
    lastSyncedAt: null,
    createdByUserId: adminId,
  });
  return doc.toObject();
}

export async function createAutomationRuleDraft(
  actor: AuthorizationActor,
  rawBody: unknown
) {
  const adminId = assertWhatsappAiAdminAccess(actor, "WhatsApp Automation Studio");
  await connectToMongoDB();
  const parsed = createAutomationRuleSchema.parse(rawBody);
  const doc = await WhatsappAutomationRuleModel.create({
    ruleId: `wrule_${randomUUID()}`,
    organizationId: parsed.organizationId || "org_default_lsf",
    name: parsed.name,
    triggerEvent: parsed.triggerEvent,
    conditions: parsed.conditions,
    actions: parsed.actions,
    publishStatus: "DRAFT",
    isEnabled: false, // Strictly disabled until explicit production approval!
    version: 1,
    versions: [
      {
        versionNumber: 1,
        snapshotSummary: `Trigger ${parsed.triggerEvent} -> ${parsed.actions.map((a) => a.actionType).join(", ")}`,
        editedByUserId: adminId,
        editedAt: new Date(),
      },
    ],
    createdByUserId: adminId,
  });
  return doc.toObject();
}

export async function createAiPromptDraft(
  actor: AuthorizationActor,
  rawBody: unknown
) {
  const adminId = assertWhatsappAiAdminAccess(actor, "AI Prompt Studio");
  await connectToMongoDB();
  const parsed = createAiPromptSchema.parse(rawBody);
  const doc = await AiAssistantPromptVersionModel.create({
    promptId: `aiprm_${randomUUID()}`,
    organizationId: parsed.organizationId || "org_default_lsf",
    name: parsed.name,
    version: 1,
    businessContext: parsed.businessContext,
    responseStyle: parsed.responseStyle,
    allowedLanguages: parsed.allowedLanguages,
    handoffTriggers: parsed.handoffTriggers,
    restrictedTopics: parsed.restrictedTopics,
    publishStatus: "DRAFT",
    createdByUserId: adminId,
  });
  return doc.toObject();
}

/**
 * Phase 50 & 53 — Super Admin Communications Overview, Cost Monitoring & Historic Outbox Audit.
 * Strictly NEVER exposes Meta access tokens, app secrets, or customer PII in overview logs.
 */
export async function getSuperAdminCommunicationOverview(
  actor: AuthorizationActor
) {
  assertWhatsappAiAdminAccess(actor, "Super Admin WhatsApp & AI Overview");
  await connectToMongoDB();

  const [
    businessNumbers,
    conversationsCount,
    openConversationsCount,
    messagesCount,
    templates,
    automations,
    prompts,
    queuePendingCount,
    historicOutboxCount,
  ] = await Promise.all([
    WhatsappBusinessNumberModel.find({}).lean(),
    WhatsappConversationModel.countDocuments({}),
    WhatsappConversationModel.countDocuments({ status: "OPEN" }),
    WhatsappMessageModel.countDocuments({}),
    WhatsappTemplateModel.find({}).sort({ createdAt: -1 }).limit(50).lean(),
    WhatsappAutomationRuleModel.find({}).sort({ createdAt: -1 }).limit(50).lean(),
    AiAssistantPromptVersionModel.find({}).sort({ createdAt: -1 }).limit(20).lean(),
    WhatsappOutboundQueueModel.countDocuments({ status: "QUEUED" }),
    isDatabaseConfigured()
      ? prisma.notificationOutboxEvent.count({}).catch(() => 0)
      : Promise.resolve(0),
  ]);

  return {
    generatedAtIso: new Date().toISOString(),
    environmentReadiness: getMetaAndAiEnvironmentReadiness(),
    metaAiPolicy: getMetaAiCompliancePolicySummary(),
    safetyGates: {
      liveWhatsappDispatchEnabled: isLiveWhatsappDispatchEnabled(),
      liveAiChatbotProductionEnabled: isLiveAiChatbotProductionEnabled(),
      bulkBroadcastCampaignEnabled: isBulkBroadcastCampaignEnabled(),
      historicOutboxAutoDispatchPrevented: true,
      existingHistoricOutboxEventsUntouched: historicOutboxCount,
    },
    metrics: {
      configuredBusinessNumbers: businessNumbers.length,
      totalConversations: conversationsCount,
      openConversations: openConversationsCount,
      totalMessagesLogged: messagesCount,
      templatesCount: templates.length,
      approvedMetaTemplatesCount: templates.filter(
        (t) => t.approvalStatus === "APPROVED_BY_META"
      ).length,
      draftAutomationRulesCount: automations.length,
      promptVersionsCount: prompts.length,
      outboundQueuePendingCount: queuePendingCount,
    },
    businessNumbers: businessNumbers.map((b) => ({
      configId: b.configId,
      organizationId: b.organizationId,
      phoneNumberId: b.phoneNumberId,
      displayPhoneNumber: b.displayPhoneNumber,
      verifiedBusinessName: b.verifiedBusinessName,
      status: b.status,
      monthlyFreeServiceQuota: b.monthlyFreeServiceQuota,
      currentMonthServiceMessagesCount: b.currentMonthServiceMessagesCount,
      monthlyBudgetCapInr: b.monthlyBudgetCapInr,
      currentMonthEstimatedCostInr: b.currentMonthEstimatedCostInr,
      aiAutomationEnabled: b.aiAutomationEnabled,
    })),
    templates,
    automations,
    prompts,
  };
}

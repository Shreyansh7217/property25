import { randomUUID } from "node:crypto";
import type {
  NotificationCategory,
  NotificationChannel,
  NotificationPriority,
  OutboxDeliveryStatus,
  Prisma,
} from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { deliverCrmNotificationEmail, getAuthBaseUrl } from "@/modules/auth/email";
import {
  dispatchSmsViaProvider,
  dispatchWhatsappViaProvider,
  isDemoOrReservedRecipient,
} from "@/modules/notifications/providers";
import {
  createUserNotification,
  isCategoryChannelEnabledForUser,
} from "@/modules/notifications/service";
import {
  cancelObsoleteScheduledReminders,
  processDueScheduledReminders,
} from "@/modules/notifications/scheduler";

export interface OutboxEnqueueInput {
  idempotencyKey: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  category?: NotificationCategory;
  priority?: NotificationPriority;
  eventType: string;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  recipientUserId?: string | null;
  entityType: string;
  entityId: string;
  templateCode?: string | null;
  templateVersion?: number;
  isDemo?: boolean;
  payload: Record<string, unknown>;
}

export async function enqueueOutboxEvents(
  events: readonly OutboxEnqueueInput[],
  tx?: Prisma.TransactionClient
): Promise<void> {
  if (events.length === 0) return;
  const db = tx ?? prisma;

  for (const ev of events) {
    const isDemo =
      Boolean(ev.isDemo) ||
      isDemoOrReservedRecipient({
        email: ev.recipientEmail,
        phone: ev.recipientPhone,
        isDemoFlag: ev.isDemo,
      });

    await db.notificationOutboxEvent.upsert({
      where: { idempotencyKey: ev.idempotencyKey },
      update: {},
      create: {
        idempotencyKey: ev.idempotencyKey,
        channel: ev.channel as NotificationChannel,
        category: ev.category ?? "SYSTEM",
        priority: ev.priority ?? "NORMAL",
        eventType: ev.eventType,
        recipientEmail: ev.recipientEmail ?? null,
        recipientPhone: ev.recipientPhone ?? null,
        recipientUserId: ev.recipientUserId ?? null,
        entityType: ev.entityType,
        entityId: ev.entityId,
        templateCode: ev.templateCode ?? null,
        templateVersion: ev.templateVersion ?? 1,
        isDemo,
        payload: ev.payload as Prisma.InputJsonValue,
        status: "PENDING",
      },
    });
  }
}

const DEFAULT_OUTBOX_MAX_AGE_HOURS = 72;

export async function processNotificationOutboxBatch(
  limit = 15,
  options?: {
    allowHistoricBacklog?: boolean;
    maxAgeHours?: number;
    /** Restrict immediate delivery to the events just queued by the caller. */
    idempotencyKeys?: readonly string[];
  }
): Promise<{
  processed: number;
  sent: number;
  devCaptured: number;
  notConfigured: number;
  failed: number;
  simulated: number;
  suppressed: number;
}> {
  if (!isDatabaseConfigured()) {
    return {
      processed: 0,
      sent: 0,
      devCaptured: 0,
      notConfigured: 0,
      failed: 0,
      simulated: 0,
      suppressed: 0,
    };
  }

  const now = new Date();
  const staleLeaseCutoff = new Date(now.getTime() - 120_000);
  const workerId = `worker-${randomUUID().slice(0, 8)}`;

  // Recover any stale PROCESSING jobs whose worker lease expired (>120s)
  if (typeof prisma.notificationOutboxEvent?.updateMany === "function") {
    try {
      await prisma.notificationOutboxEvent.updateMany({
        where: {
          status: "PROCESSING",
          lockedAt: { lt: staleLeaseCutoff },
        },
        data: {
          status: "RETRY_SCHEDULED",
          lockedAt: null,
          lockedByWorker: null,
        },
      });
    } catch {
      // Ignore in partial unit test mocks
    }
  }

  const candidates = await prisma.notificationOutboxEvent.findMany({
    where: {
      status: { in: ["PENDING", "QUEUED", "FAILED", "RETRY_SCHEDULED"] },
      nextAttemptAt: { lte: now },
      attemptCount: { lt: 3 },
      ...(options?.idempotencyKeys ? { idempotencyKey: { in: [...options.idempotencyKeys] } } : {}),
    },
    orderBy: [{ createdAt: "asc" }],
    take: limit,
  });

  let processed = 0;
  let sent = 0;
  let devCaptured = 0;
  let notConfigured = 0;
  let failed = 0;
  let simulated = 0;
  let suppressed = 0;

  for (const row of candidates) {
    const claimed = await prisma.notificationOutboxEvent.updateMany({
      where: {
        id: row.id,
        status: { in: ["PENDING", "QUEUED", "FAILED", "RETRY_SCHEDULED"] },
      },
      data: {
        status: "PROCESSING",
        lockedAt: now,
        lockedByWorker: workerId,
        attemptCount: { increment: 1 },
      },
    });
    if (claimed.count !== 1) continue;

    processed += 1;
    const payload = (row.payload ?? {}) as Record<string, unknown>;
    let finalStatus: OutboxDeliveryStatus = "FAILED";
    let providerName: string | null = null;
    let providerMessageId: string | null = null;
    let providerResponse: Prisma.InputJsonValue | undefined;
    let failureCode: string | null = null;
    let lastError: string | null = null;

    // 1. Re-check recipient preference immediately before external dispatch
    if (row.recipientUserId && row.category) {
      const stillEnabled = await isCategoryChannelEnabledForUser({
        userId: row.recipientUserId,
        category: row.category,
        channel: row.channel,
        isEssentialSecurity: row.eventType === "SECURITY_ALERT",
      });
      if (!stillEnabled) {
        await prisma.notificationOutboxEvent.update({
          where: { id: row.id },
          data: {
            status: "SUPPRESSED",
            providerName: "preference-policy-guard",
            failureCode: "USER_OPT_OUT",
            lastError: "Suppressed at dispatch time due to updated user notification preferences.",
            lockedAt: null,
            lockedByWorker: null,
            processedAt: new Date(),
          },
        });
        suppressed += 1;
        continue;
      }
    }

    // 2. Enforce historic backlog safety guard (prevent accidental historic email blasts on provider activation)
    const configuredMaxHours = Number(process.env.OUTBOX_MAX_AGE_HOURS);
    const maxAgeHours =
      options?.maxAgeHours ??
      (Number.isFinite(configuredMaxHours) && configuredMaxHours > 0
        ? configuredMaxHours
        : DEFAULT_OUTBOX_MAX_AGE_HOURS);
    const createdMs = row.createdAt ? new Date(row.createdAt).getTime() : now.getTime();
    const isStaleBacklog =
      !options?.allowHistoricBacklog &&
      Number.isFinite(createdMs) &&
      now.getTime() - createdMs > maxAgeHours * 3_600_000;

    if (isStaleBacklog) {
      await prisma.notificationOutboxEvent.update({
        where: { id: row.id },
        data: {
          status: "SUPPRESSED",
          providerName: "historic-backlog-guard",
          failureCode: "STALE_BACKLOG_GUARD",
          lastError: `Quarantined stale outbox event older than ${maxAgeHours}h to prevent unintended historic blasts.`,
          lockedAt: null,
          lockedByWorker: null,
          processedAt: new Date(),
        },
      });
      suppressed += 1;
      continue;
    }

    // 3. Enforce demo outbound safeguard (never send live external messages when explicitly flagged as demo)
    if (row.isDemo === true || payload.forceDemoSimulation === true) {
      await prisma.notificationOutboxEvent.update({
        where: { id: row.id },
        data: {
          status: "SIMULATED",
          providerName: "demo-sandbox-guard",
          providerMessageId: `sim_${row.channel.toLowerCase()}_${row.id.slice(-8)}`,
          lastError: null,
          sentAt: new Date(),
          processedAt: new Date(),
          lockedAt: null,
          lockedByWorker: null,
        },
      });
      simulated += 1;
      continue;
    }

    try {
    if (row.channel === "EMAIL") {
      if (!row.recipientEmail) {
        finalStatus = "FAILED";
        failureCode = "MISSING_EMAIL";
        lastError = "Missing recipient email address.";
      } else {
        const actionPath = typeof payload.actionPath === "string" ? payload.actionPath : "/";
        const actionUrl = actionPath.startsWith("http")
          ? actionPath
          : `${getAuthBaseUrl()}${actionPath}`;

        const res = await deliverCrmNotificationEmail({
          to: row.recipientEmail,
          subject: String(payload.subject ?? "property25 Property Update"),
          heading: String(payload.heading ?? "property25 Notification"),
          body: String(payload.body ?? "You have an update on property25."),
          actionUrl,
          actionLabel:
            typeof payload.actionLabel === "string" ? payload.actionLabel : "Open Dashboard",
        });

        const selectedProvider = process.env.EMAIL_PROVIDER?.trim().toLowerCase();
        providerName = res.status === "dev_capture" ? "development-capture"
          : selectedProvider === "brevo" || selectedProvider === "resend" ? selectedProvider : "unconfigured";
        providerMessageId = res.providerMessageId;
        lastError = res.error;
        if (res.status === "sent") {
          finalStatus = "SENT";
          sent += 1;
        } else if (res.status === "dev_capture") {
          finalStatus = "DEV_CAPTURED";
          devCaptured += 1;
        } else if (res.status === "not_configured") {
          finalStatus = "NOT_CONFIGURED";
          failureCode = "EMAIL_NOT_CONFIGURED";
          notConfigured += 1;
        } else {
          finalStatus = row.attemptCount + 1 >= row.maxAttempts ? "DEAD_LETTER" : "FAILED";
          failureCode = "PROVIDER_REJECTED";
          failed += 1;
        }
      }
    } else if (row.channel === "SMS") {
      if (!row.recipientPhone) {
        finalStatus = "FAILED";
        failureCode = "MISSING_PHONE";
        lastError = "Missing recipient phone number.";
      } else {
        const smsRes = await dispatchSmsViaProvider({
          toPhone: row.recipientPhone,
          message: String(payload.body ?? payload.heading ?? "property25 update"),
          dltTemplateId:
            typeof payload.dltTemplateId === "string" ? payload.dltTemplateId : "DLT_1007168900001",
          isDemo: row.isDemo,
        });
        providerName = smsRes.providerName;
        providerMessageId = smsRes.providerMessageId;
        failureCode = smsRes.failureCode;
        lastError = smsRes.error;
        if (smsRes.status === "PROVIDER_ACCEPTED") {
          finalStatus = "PROVIDER_ACCEPTED";
          sent += 1;
        } else if (smsRes.status === "SIMULATED") {
          finalStatus = "SIMULATED";
          simulated += 1;
        } else if (smsRes.status === "NOT_CONFIGURED") {
          finalStatus = "NOT_CONFIGURED";
          notConfigured += 1;
        } else {
          finalStatus = row.attemptCount + 1 >= row.maxAttempts ? "DEAD_LETTER" : "FAILED";
          failed += 1;
        }
      }
    } else if (row.channel === "WHATSAPP") {
      if (!row.recipientPhone) {
        finalStatus = "FAILED";
        failureCode = "MISSING_PHONE";
        lastError = "Missing recipient phone number.";
      } else {
        const templateParams = Array.isArray(payload.templateParams)
          ? payload.templateParams.map((item) => String(item))
          : [String(payload.heading ?? "property25 Update")];
        const waRes = await dispatchWhatsappViaProvider({
          toPhone: row.recipientPhone,
          templateName: row.templateCode ?? "bhumisetu_enquiry_update",
          bodyParams: templateParams,
          hasExplicitOptIn: payload.whatsappOptIn !== false,
          isDemo: row.isDemo,
        });
        providerName = waRes.providerName;
        providerMessageId = waRes.providerMessageId;
        failureCode = waRes.failureCode;
        lastError = waRes.error;

        if (waRes.status === "PROVIDER_ACCEPTED") {
          finalStatus = "SENT";
          sent += 1;
        } else if (waRes.status === "SIMULATED") {
          finalStatus = "SIMULATED";
          simulated += 1;
        } else if (waRes.status === "SUPPRESSED") {
          finalStatus = "SUPPRESSED";
          suppressed += 1;
        } else if (waRes.status === "NOT_CONFIGURED") {
          finalStatus = "NOT_CONFIGURED";
          notConfigured += 1;
        } else {
          finalStatus = row.attemptCount + 1 >= row.maxAttempts ? "DEAD_LETTER" : "FAILED";
          failed += 1;
        }
      }
    }
    } catch (dispatchError) {
      finalStatus = row.attemptCount + 1 >= row.maxAttempts ? "DEAD_LETTER" : "FAILED";
      failureCode = "DISPATCH_EXCEPTION";
      lastError =
        dispatchError instanceof Error
          ? dispatchError.message.slice(0, 500)
          : "Unexpected outbox dispatch exception.";
      failed += 1;
    }

    // Exponential backoff with jitter (15–45 seconds jitter)
    const jitterSeconds = Math.floor(Math.random() * 30) + 15;
    const backoffSeconds = Math.pow(2, row.attemptCount + 1) * 300 + jitterSeconds;

    await prisma.notificationOutboxEvent.update({
      where: { id: row.id },
      data: {
        status: finalStatus,
        providerName,
        providerMessageId,
        providerResponse,
        failureCode,
        lastError,
        lockedAt: null,
        lockedByWorker: null,
        sentAt:
          finalStatus === "SENT" ||
          finalStatus === "PROVIDER_ACCEPTED" ||
          finalStatus === "DEV_CAPTURED" ||
          finalStatus === "SIMULATED"
            ? new Date()
            : row.sentAt,
        nextAttemptAt:
          finalStatus === "FAILED"
            ? new Date(Date.now() + backoffSeconds * 1000)
            : row.nextAttemptAt,
        processedAt:
          finalStatus === "SENT" ||
          finalStatus === "PROVIDER_ACCEPTED" ||
          finalStatus === "DEV_CAPTURED" ||
          finalStatus === "SIMULATED" ||
          finalStatus === "SUPPRESSED" ||
          finalStatus === "NOT_CONFIGURED" ||
          finalStatus === "DEAD_LETTER"
            ? new Date()
            : null,
      },
    });
  }

  return {
    processed,
    sent,
    devCaptured,
    notConfigured,
    failed,
    simulated,
    suppressed,
  };
}

export async function dispatchDueFollowUpReminders(limit = 50): Promise<{
  checked: number;
  dispatched: number;
  scheduledRemindersDispatched?: number;
}> {
  if (!isDatabaseConfigured()) return { checked: 0, dispatched: 0 };

  const now = new Date();
  const dueItems = await prisma.leadFollowUp.findMany({
    where: {
      status: "PENDING",
      reminderSentAt: null,
      dueAt: { lte: now },
    },
    orderBy: [{ dueAt: "asc" }],
    take: limit,
    include: {
      lead: {
        include: {
          property: { select: { title: true, referenceCode: true } },
          enquiry: { select: { guestName: true } },
        },
      },
      assignedTo: { select: { id: true, email: true, fullName: true } },
    },
  });

  let dispatched = 0;
  for (const item of dueItems) {
    const claimed = await prisma.leadFollowUp.updateMany({
      where: { id: item.id, reminderSentAt: null, status: "PENDING" },
      data: { reminderSentAt: now },
    });
    if (claimed.count !== 1) continue;

    const leadName = item.lead.enquiry.guestName;
    const propLabel = item.lead.property?.title ?? "Property Enquiry";

    await createUserNotification({
      userId: item.assignedToUserId,
      type: "SYSTEM_ANNOUNCEMENT",
      eventKey: "FOLLOW_UP_DUE",
      category: "FOLLOW_UPS",
      priority: "HIGH",
      title: `Follow-Up Due: ${leadName}`,
      body: `Scheduled follow-up for "${propLabel}" is due now.${item.note ? ` Note: ${item.note}` : ""}`,
      actionUrl: `/dashboard/broker/leads/${item.leadId}`,
      relatedEntityType: "LeadFollowUp",
      relatedEntityId: item.id,
      idempotencyKey: `inapp:followup-reminder:${item.id}`,
      metadata: { leadId: item.leadId, followUpId: item.id },
    });

    await enqueueOutboxEvents([
      {
        idempotencyKey: `followup-reminder:${item.id}`,
        channel: "EMAIL",
        category: "FOLLOW_UPS",
        priority: "HIGH",
        eventType: "FOLLOW_UP_DUE",
        recipientEmail: item.assignedTo.email,
        recipientUserId: item.assignedToUserId,
        entityType: "LeadFollowUp",
        entityId: item.id,
        templateCode: "followup_reminder",
        payload: {
          subject: `Follow-up due for ${leadName} — property25 CRM`,
          heading: `Follow-Up Reminder: ${leadName}`,
          body: `You have a scheduled follow-up on "${propLabel}". ${item.note ?? ""}`,
          actionPath: `/dashboard/broker/leads/${item.leadId}`,
          actionLabel: "Open Lead Workspace",
        },
      },
    ]);

    await cancelObsoleteScheduledReminders({
      relatedEntityType: "LeadFollowUp",
      relatedEntityId: item.id,
      reason: "Dispatched by due follow-up worker",
    });

    dispatched += 1;
  }

  // Also process any due ScheduledReminder rows (SiteVisit 24h/day-of & LeadFollowUp reminders)
  const scheduledResult = await processDueScheduledReminders(limit);

  if (dispatched > 0 || scheduledResult.dispatched > 0) {
    await processNotificationOutboxBatch(dispatched + scheduledResult.dispatched + 5);
  }

  return {
    checked: dueItems.length + scheduledResult.checked,
    dispatched: dispatched + scheduledResult.dispatched,
    scheduledRemindersDispatched: scheduledResult.dispatched,
  };
}

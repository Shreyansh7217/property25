import type { NotificationChannel, OutboxDeliveryStatus, Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  assertPermission,
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { deliverCrmNotificationEmail } from "@/modules/auth/email";
import { processNotificationOutboxBatch } from "@/modules/crm/notifications-outbox";
import {
  DEFAULT_NOTIFICATION_TEMPLATES,
  NOTIFICATION_EVENT_REGISTRY,
  renderBrandedNotificationEmail,
} from "@/modules/notifications/event-registry";
import {
  getNotificationProvidersHealth,
  maskRecipientIdentifier,
} from "@/modules/notifications/providers";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  ALLOWED_TEMPLATE_VARIABLES,
  notificationPlatformSettingsSchema,
  notificationTemplateDraftSchema,
  type NotificationPlatformSettingsInput,
  type NotificationTemplateDraftInput,
} from "@/validations/notifications";

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function assertAdminNotificationAccess(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (
    !actor.roles.includes("SUPER_ADMIN") &&
    !hasPermission(actor, "admin:access_dashboard")
  ) {
    throw new AuthorizationError(
      "Admin privileges required to access notification operations.",
      403,
      "FORBIDDEN"
    );
  }
  return actor;
}

export const DEFAULT_NOTIFICATION_PLATFORM_SETTINGS: NotificationPlatformSettingsInput = {
  enableInApp: true,
  enableEmail: true,
  enableSms: false,
  enableWhatsapp: false,
  activeEmailProvider: "BREVO",
  activeSmsProvider: "MSG91",
  activeWhatsappProvider: "META_CLOUD",
  siteVisitReminderHoursBefore: 24,
  siteVisitDayOfReminderHourIst: 9,
  followUpReminderMinutesBefore: 30,
  overdueFollowUpEscalationHours: 24,
  listingExpiryReminderDaysBefore: 7,
  maxOutboxRetries: 3,
  retryBaseDelaySeconds: 60,
  workerBatchSize: 25,
  workerLeaseSeconds: 120,
  pollingIntervalSeconds: 25,
  retentionDays: 180,
  blockDemoExternalDelivery: true,
};

export async function getNotificationPlatformSettings(): Promise<NotificationPlatformSettingsInput> {
  if (
    !isDatabaseConfigured() ||
    typeof prisma.notificationPlatformSettings?.findUnique !== "function"
  ) {
    return DEFAULT_NOTIFICATION_PLATFORM_SETTINGS;
  }

  try {
    const row = await prisma.notificationPlatformSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_NOTIFICATION_PLATFORM_SETTINGS;
    return {
      enableInApp: row.enableInApp,
      enableEmail: row.enableEmail,
      enableSms: row.enableSms,
      enableWhatsapp: row.enableWhatsapp,
      activeEmailProvider: (row.activeEmailProvider === "DEV_CAPTURE"
        ? "DEV_CAPTURE"
        : row.activeEmailProvider === "RESEND" ? "RESEND" : "BREVO") as "BREVO" | "RESEND" | "DEV_CAPTURE",
      activeSmsProvider: (row.activeSmsProvider === "TWILIO"
        ? "TWILIO"
        : "MSG91") as "MSG91" | "TWILIO",
      activeWhatsappProvider: "META_CLOUD",
      siteVisitReminderHoursBefore: row.siteVisitReminderHoursBefore,
      siteVisitDayOfReminderHourIst: row.siteVisitDayOfReminderHourIst,
      followUpReminderMinutesBefore: row.followUpReminderMinutesBefore,
      overdueFollowUpEscalationHours: row.overdueFollowUpEscalationHours,
      listingExpiryReminderDaysBefore: row.listingExpiryReminderDaysBefore,
      maxOutboxRetries: row.maxOutboxRetries,
      retryBaseDelaySeconds: row.retryBaseDelaySeconds,
      workerBatchSize: row.workerBatchSize,
      workerLeaseSeconds: row.workerLeaseSeconds,
      pollingIntervalSeconds: row.pollingIntervalSeconds,
      retentionDays: row.retentionDays,
      blockDemoExternalDelivery: row.blockDemoExternalDelivery,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PLATFORM_SETTINGS;
  }
}

export async function updateNotificationPlatformSettings(
  actor: AuthorizationActor | null,
  rawInput: unknown
): Promise<NotificationPlatformSettingsInput> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_system_settings");
  const input = notificationPlatformSettingsSchema.parse(rawInput);

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.notificationPlatformSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...input, updatedById: actor.userId },
      update: { ...input, updatedById: actor.userId },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.notifications.settings_updated",
        entityType: "NotificationPlatformSettings",
        entityId: "default",
        nextState: toJson(input),
      },
    });
  });

  return input;
}

export async function getAdminNotificationsOverview(actor: AuthorizationActor | null) {
  assertAdminNotificationAccess(actor);
  const providersHealth = getNotificationProvidersHealth();
  const settings = await getNotificationPlatformSettings();

  if (!isDatabaseConfigured()) {
    return {
      providersHealth,
      settings,
      metrics: {
        totalInAppNotifications: 0,
        unreadInAppNotifications: 0,
        demoInAppNotifications: 0,
        totalOutboxEvents: 0,
        deliveredOrAcceptedCount: 0,
        devCapturedOrSimulatedCount: 0,
        pendingQueueCount: 0,
        failedOrDeadLetterCount: 0,
        suppressedCount: 0,
        scheduledRemindersCount: 0,
      },
      byChannel: [],
      byStatus: [],
      byCategory: [],
    };
  }

  const [
    totalInApp,
    unreadInApp,
    demoInApp,
    totalOutbox,
    deliveredCount,
    simulatedOrDevCount,
    pendingQueueCount,
    failedCount,
    suppressedCount,
    scheduledRemindersCount,
    byChannel,
    byStatus,
    byCategory,
  ] = await Promise.all([
    prisma.notification.count(),
    prisma.notification.count({ where: { readAt: null, archivedAt: null } }),
    prisma.notification.count({ where: { isDemo: true } }),
    prisma.notificationOutboxEvent.count(),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["SENT", "PROVIDER_ACCEPTED", "DELIVERED"] } },
    }),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["DEV_CAPTURED", "SIMULATED"] } },
    }),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["PENDING", "QUEUED", "PROCESSING", "RETRY_SCHEDULED"] } },
    }),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["FAILED", "DEAD_LETTER"] } },
    }),
    prisma.notificationOutboxEvent.count({
      where: { status: { in: ["SUPPRESSED", "SKIPPED_OPT_OUT", "CANCELLED"] } },
    }),
    prisma.scheduledReminder.count({ where: { status: "SCHEDULED" } }),
    prisma.notificationOutboxEvent.groupBy({
      by: ["channel"],
      _count: { _all: true },
    }),
    prisma.notificationOutboxEvent.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.notification.groupBy({
      by: ["category"],
      _count: { _all: true },
    }),
  ]);

  return {
    providersHealth,
    settings,
    metrics: {
      totalInAppNotifications: totalInApp,
      unreadInAppNotifications: unreadInApp,
      demoInAppNotifications: demoInApp,
      totalOutboxEvents: totalOutbox,
      deliveredOrAcceptedCount: deliveredCount,
      devCapturedOrSimulatedCount: simulatedOrDevCount,
      pendingQueueCount,
      failedOrDeadLetterCount: failedCount,
      suppressedCount,
      scheduledRemindersCount,
    },
    byChannel: byChannel.map((r) => ({ channel: r.channel, count: r._count._all })),
    byStatus: byStatus.map((r) => ({ status: r.status, count: r._count._all })),
    byCategory: byCategory.map((r) => ({ category: r.category, count: r._count._all })),
  };
}

export async function listAdminDeliveryLogs(
  actor: AuthorizationActor | null,
  rawQuery?: {
    channel?: string;
    status?: string;
    eventType?: string;
    q?: string;
    includeDemo?: boolean;
    page?: number;
    pageSize?: number;
  }
) {
  assertAdminNotificationAccess(actor);
  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: 1, pageSize: 25, totalPages: 0 };
  }

  const page = Math.max(1, Number(rawQuery?.page) || 1);
  const pageSize = Math.min(60, Math.max(5, Number(rawQuery?.pageSize) || 25));
  const skip = (page - 1) * pageSize;

  const where: Prisma.NotificationOutboxEventWhereInput = {
    ...(rawQuery?.channel && rawQuery.channel !== "ALL"
      ? { channel: rawQuery.channel as NotificationChannel }
      : {}),
    ...(rawQuery?.status && rawQuery.status !== "ALL"
      ? { status: rawQuery.status as OutboxDeliveryStatus }
      : {}),
    ...(rawQuery?.eventType && rawQuery.eventType !== "ALL"
      ? { eventType: rawQuery.eventType }
      : {}),
    ...(rawQuery?.includeDemo === false ? { isDemo: false } : {}),
    ...(rawQuery?.q
      ? {
          OR: [
            { eventType: { contains: rawQuery.q, mode: "insensitive" } },
            { templateCode: { contains: rawQuery.q, mode: "insensitive" } },
            { entityId: { contains: rawQuery.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, totalCount] = await Promise.all([
    prisma.notificationOutboxEvent.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: pageSize,
    }),
    prisma.notificationOutboxEvent.count({ where }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      idempotencyKey: r.idempotencyKey,
      channel: r.channel,
      category: r.category,
      priority: r.priority,
      eventType: r.eventType,
      maskedRecipient: maskRecipientIdentifier(r.recipientEmail || r.recipientPhone),
      entityType: r.entityType,
      entityId: r.entityId,
      templateCode: r.templateCode,
      templateVersion: r.templateVersion,
      status: r.status,
      attemptCount: r.attemptCount,
      maxAttempts: r.maxAttempts,
      providerName: r.providerName,
      providerMessageId: r.providerMessageId,
      failureCode: r.failureCode,
      lastError: r.lastError,
      isDemo: r.isDemo,
      scheduledAt: r.scheduledAt.toISOString(),
      nextAttemptAt: r.nextAttemptAt.toISOString(),
      sentAt: r.sentAt?.toISOString() ?? null,
      deliveredAt: r.deliveredAt?.toISOString() ?? null,
      processedAt: r.processedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    totalCount,
    page,
    pageSize,
    totalPages: Math.ceil(totalCount / pageSize),
  };
}

export async function listAdminQueueAndReminders(actor: AuthorizationActor | null) {
  assertAdminNotificationAccess(actor);
  if (!isDatabaseConfigured()) {
    return { outboxQueue: [], scheduledReminders: [] };
  }

  const [outboxQueue, scheduledReminders] = await Promise.all([
    prisma.notificationOutboxEvent.findMany({
      where: {
        status: {
          in: ["PENDING", "QUEUED", "PROCESSING", "RETRY_SCHEDULED", "FAILED", "DEAD_LETTER"],
        },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 50,
    }),
    prisma.scheduledReminder.findMany({
      orderBy: [{ scheduledAt: "asc" }],
      take: 50,
    }),
  ]);

  return {
    outboxQueue: outboxQueue.map((r) => ({
      id: r.id,
      channel: r.channel,
      eventType: r.eventType,
      maskedRecipient: maskRecipientIdentifier(r.recipientEmail || r.recipientPhone),
      status: r.status,
      attemptCount: r.attemptCount,
      maxAttempts: r.maxAttempts,
      nextAttemptAt: r.nextAttemptAt.toISOString(),
      lastError: r.lastError,
      isDemo: r.isDemo,
      createdAt: r.createdAt.toISOString(),
    })),
    scheduledReminders: scheduledReminders.map((rem) => ({
      id: rem.id,
      reminderType: rem.reminderType,
      recipientUserId: rem.recipientUserId,
      relatedEntityType: rem.relatedEntityType,
      relatedEntityId: rem.relatedEntityId,
      scheduledAt: rem.scheduledAt.toISOString(),
      timezone: rem.timezone,
      status: rem.status,
      cancellationReason: rem.cancellationReason,
      isDemo: rem.isDemo,
      processedAt: rem.processedAt?.toISOString() ?? null,
    })),
  };
}

export async function manageAdminQueueItem(
  actor: AuthorizationActor | null,
  input: {
    targetType: "OUTBOX_JOB" | "SCHEDULED_REMINDER";
    id: string;
    action: "RETRY" | "CANCEL" | "RUN_WORKER_NOW";
  }
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_system_settings");

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  if (input.action === "RUN_WORKER_NOW") {
    const batchResult = await processNotificationOutboxBatch(25);
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "admin.notifications.worker_triggered",
        entityType: "NotificationOutboxEvent",
        entityId: "batch",
        nextState: toJson(batchResult),
      },
    });
    return { workerRun: batchResult };
  }

  if (input.targetType === "OUTBOX_JOB") {
    const row = await prisma.notificationOutboxEvent.findUnique({
      where: { id: input.id },
    });
    if (!row) throw new PropertyNotFoundError("Outbox delivery job not found.");

    if (input.action === "RETRY") {
      if (row.status === "SUPPRESSED" || row.status === "SKIPPED_OPT_OUT") {
        throw new PropertyConflictError(
          "Cannot retry a job that was suppressed due to recipient opt-out."
        );
      }
      const updated = await prisma.notificationOutboxEvent.update({
        where: { id: row.id },
        data: {
          status: "RETRY_SCHEDULED",
          attemptCount: 0,
          nextAttemptAt: new Date(),
          lockedAt: null,
          lockedByWorker: null,
          lastError: null,
        },
      });
      await prisma.auditLog.create({
        data: {
          actorId: actor.userId,
          action: "admin.notifications.outbox_retried",
          entityType: "NotificationOutboxEvent",
          entityId: row.id,
          nextState: { status: updated.status },
        },
      });
      return { updatedId: updated.id, status: updated.status };
    }

    if (input.action === "CANCEL") {
      const updated = await prisma.notificationOutboxEvent.update({
        where: { id: row.id },
        data: {
          status: "CANCELLED",
          processedAt: new Date(),
          lockedAt: null,
          lockedByWorker: null,
        },
      });
      await prisma.auditLog.create({
        data: {
          actorId: actor.userId,
          action: "admin.notifications.outbox_cancelled",
          entityType: "NotificationOutboxEvent",
          entityId: row.id,
          nextState: { status: updated.status },
        },
      });
      return { updatedId: updated.id, status: updated.status };
    }
  }

  if (input.targetType === "SCHEDULED_REMINDER") {
    const rem = await prisma.scheduledReminder.findUnique({ where: { id: input.id } });
    if (!rem) throw new PropertyNotFoundError("Scheduled reminder not found.");

    const updated = await prisma.scheduledReminder.update({
      where: { id: rem.id },
      data:
        input.action === "CANCEL"
          ? {
              status: "CANCELLED",
              cancelledAt: new Date(),
              cancellationReason: "Cancelled manually by Super Admin",
            }
          : {
              status: "SCHEDULED",
              scheduledAt: new Date(),
              cancelledAt: null,
              cancellationReason: null,
            },
    });
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: `admin.notifications.reminder_${input.action.toLowerCase()}`,
        entityType: "ScheduledReminder",
        entityId: rem.id,
        nextState: { status: updated.status },
      },
    });
    return { updatedId: updated.id, status: updated.status };
  }

  throw new PropertyValidationError("Unsupported queue management action.");
}

// ============================================================================
// TEMPLATE MANAGEMENT, VERSIONING & SAFE PREVIEW
// ============================================================================

export async function ensureDefaultNotificationTemplatesSeeded() {
  if (
    !isDatabaseConfigured() ||
    typeof prisma.notificationTemplate?.upsert !== "function"
  ) {
    return;
  }

  for (const tmpl of DEFAULT_NOTIFICATION_TEMPLATES) {
    await prisma.notificationTemplate.upsert({
      where: {
        templateKey_channel_locale: {
          templateKey: tmpl.templateKey,
          channel: tmpl.channel,
          locale: "en-IN",
        },
      },
      update: {},
      create: {
        templateKey: tmpl.templateKey,
        channel: tmpl.channel,
        locale: "en-IN",
        name: tmpl.name,
        category: tmpl.category,
        eventKey: tmpl.eventKey,
        subject: tmpl.subject,
        heading: tmpl.heading,
        bodyTemplate: tmpl.bodyTemplate,
        ctaLabel: tmpl.ctaLabel,
        ctaUrlTemplate: tmpl.ctaUrlTemplate,
        supportedVariables: [...tmpl.supportedVariables],
        externalTemplateName: tmpl.externalTemplateName ?? null,
        externalApprovalStatus: tmpl.externalApprovalStatus ?? "LOCAL_ONLY",
        status: "PUBLISHED",
        version: 1,
        publishedVersion: 1,
      },
    });
  }
}

export async function listAdminNotificationTemplates(actor: AuthorizationActor | null) {
  assertAdminNotificationAccess(actor);
  if (!isDatabaseConfigured()) {
    return {
      items: DEFAULT_NOTIFICATION_TEMPLATES.map((t, idx) => ({
        id: `default_${idx}`,
        templateKey: t.templateKey,
        channel: t.channel,
        locale: "en-IN",
        name: t.name,
        category: t.category,
        eventKey: t.eventKey,
        subject: t.subject,
        heading: t.heading,
        bodyTemplate: t.bodyTemplate,
        ctaLabel: t.ctaLabel,
        ctaUrlTemplate: t.ctaUrlTemplate,
        supportedVariables: [...t.supportedVariables],
        externalTemplateName: t.externalTemplateName ?? null,
        externalApprovalStatus: t.externalApprovalStatus ?? "LOCAL_ONLY",
        status: "PUBLISHED",
        draftPayload: null,
        version: 1,
        publishedVersion: 1,
        publishedAt: new Date().toISOString(),
        revisions: [],
      })),
      allowedVariables: [...ALLOWED_TEMPLATE_VARIABLES],
      events: Object.values(NOTIFICATION_EVENT_REGISTRY),
    };
  }

  await ensureDefaultNotificationTemplatesSeeded();

  const rows = await prisma.notificationTemplate.findMany({
    orderBy: [{ channel: "asc" }, { name: "asc" }],
    include: {
      revisions: {
        orderBy: [{ version: "desc" }],
        take: 10,
      },
    },
  });

  return {
    items: rows.map((r) => ({
      id: r.id,
      templateKey: r.templateKey,
      channel: r.channel,
      locale: r.locale,
      name: r.name,
      category: r.category,
      eventKey: r.eventKey,
      subject: r.subject,
      heading: r.heading,
      bodyTemplate: r.bodyTemplate,
      ctaLabel: r.ctaLabel,
      ctaUrlTemplate: r.ctaUrlTemplate,
      supportedVariables: r.supportedVariables,
      externalTemplateName: r.externalTemplateName,
      externalApprovalStatus: r.externalApprovalStatus,
      status: r.status,
      draftPayload: r.draftPayload as NotificationTemplateDraftInput | null,
      version: r.version,
      publishedVersion: r.publishedVersion,
      publishedAt: r.publishedAt.toISOString(),
      revisions: r.revisions.map((rev) => ({
        id: rev.id,
        version: rev.version,
        event: rev.event,
        createdAt: rev.createdAt.toISOString(),
      })),
    })),
    allowedVariables: [...ALLOWED_TEMPLATE_VARIABLES],
    events: Object.values(NOTIFICATION_EVENT_REGISTRY),
  };
}

export async function saveNotificationTemplateDraft(
  actor: AuthorizationActor | null,
  templateId: string,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_content");

  const input = notificationTemplateDraftSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database required.");

  const existing = await prisma.notificationTemplate.findUnique({
    where: { id: templateId },
  });
  if (!existing) throw new PropertyNotFoundError("Notification template not found.");

  // For WhatsApp templates, local edits cannot self-mark APPROVED_EXTERNAL unless SUPER_ADMIN
  const nextExternalStatus =
    existing.channel === "WHATSAPP" && !actor.roles.includes("SUPER_ADMIN")
      ? "PENDING_META_APPROVAL"
      : (input.externalApprovalStatus ?? existing.externalApprovalStatus);

  const nextVersion = existing.version + 1;
  const draftPayload: NotificationTemplateDraftInput = {
    ...input,
    externalApprovalStatus: nextExternalStatus as NotificationTemplateDraftInput["externalApprovalStatus"],
  };

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.notificationTemplate.update({
      where: { id: existing.id },
      data: {
        draftPayload: toJson(draftPayload),
        version: nextVersion,
        updatedById: actor.userId,
      },
    });
    await tx.notificationTemplateRevision.create({
      data: {
        templateId: existing.id,
        version: nextVersion,
        event: "DRAFT_SAVED",
        snapshot: toJson(draftPayload),
        createdById: actor.userId,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.notifications.template_draft_saved",
        entityType: "NotificationTemplate",
        entityId: existing.id,
        nextState: toJson(draftPayload),
      },
    });
    return row;
  });

  return { id: updated.id, version: updated.version, draft: draftPayload };
}

export async function publishNotificationTemplate(
  actor: AuthorizationActor | null,
  templateId: string,
  rawInput?: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_content");
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database required.");

  const existing = await prisma.notificationTemplate.findUnique({
    where: { id: templateId },
  });
  if (!existing) throw new PropertyNotFoundError("Notification template not found.");

  const payload: NotificationTemplateDraftInput = rawInput
    ? notificationTemplateDraftSchema.parse(rawInput)
    : existing.draftPayload
      ? notificationTemplateDraftSchema.parse(existing.draftPayload)
      : {
          name: existing.name,
          subject: existing.subject,
          heading: existing.heading,
          bodyTemplate: existing.bodyTemplate,
          ctaLabel: existing.ctaLabel,
          ctaUrlTemplate: existing.ctaUrlTemplate,
          externalTemplateName: existing.externalTemplateName,
          externalApprovalStatus: existing.externalApprovalStatus as NotificationTemplateDraftInput["externalApprovalStatus"],
        };

  const nextVersion = existing.version + 1;

  const published = await prisma.$transaction(async (tx) => {
    const row = await tx.notificationTemplate.update({
      where: { id: existing.id },
      data: {
        name: payload.name,
        subject: payload.subject ?? existing.subject,
        heading: payload.heading ?? existing.heading,
        bodyTemplate: payload.bodyTemplate,
        ctaLabel: payload.ctaLabel ?? existing.ctaLabel,
        ctaUrlTemplate: payload.ctaUrlTemplate ?? existing.ctaUrlTemplate,
        externalTemplateName: payload.externalTemplateName ?? existing.externalTemplateName,
        externalApprovalStatus:
          existing.channel === "WHATSAPP" && payload.externalApprovalStatus === "APPROVED_EXTERNAL" && !actor.roles.includes("SUPER_ADMIN")
            ? "PENDING_META_APPROVAL"
            : (payload.externalApprovalStatus ?? existing.externalApprovalStatus),
        draftPayload: toJson(payload),
        status: "PUBLISHED",
        version: nextVersion,
        publishedVersion: nextVersion,
        publishedAt: new Date(),
        updatedById: actor.userId,
      },
    });

    await tx.notificationTemplateRevision.create({
      data: {
        templateId: existing.id,
        version: nextVersion,
        event: "PUBLISHED",
        snapshot: toJson(payload),
        createdById: actor.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.notifications.template_published",
        entityType: "NotificationTemplate",
        entityId: existing.id,
        nextState: toJson({ version: nextVersion, templateKey: existing.templateKey }),
      },
    });
    return row;
  });

  return {
    id: published.id,
    publishedVersion: published.publishedVersion,
    publishedAt: published.publishedAt.toISOString(),
  };
}

export async function restoreNotificationTemplateRevision(
  actor: AuthorizationActor | null,
  templateId: string,
  revisionId: string
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_content");
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database required.");

  const [existing, rev] = await Promise.all([
    prisma.notificationTemplate.findUnique({ where: { id: templateId } }),
    prisma.notificationTemplateRevision.findUnique({ where: { id: revisionId } }),
  ]);
  if (!existing || !rev || rev.templateId !== existing.id) {
    throw new PropertyNotFoundError("Template revision not found.");
  }

  const snapshot = notificationTemplateDraftSchema.parse(rev.snapshot);
  const nextVersion = existing.version + 1;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.notificationTemplate.update({
      where: { id: existing.id },
      data: {
        name: snapshot.name,
        subject: snapshot.subject,
        heading: snapshot.heading,
        bodyTemplate: snapshot.bodyTemplate,
        ctaLabel: snapshot.ctaLabel,
        ctaUrlTemplate: snapshot.ctaUrlTemplate,
        draftPayload: toJson(snapshot),
        version: nextVersion,
        publishedVersion: nextVersion,
        publishedAt: new Date(),
        updatedById: actor.userId,
      },
    });

    await tx.notificationTemplateRevision.create({
      data: {
        templateId: existing.id,
        version: nextVersion,
        event: "RESTORED",
        snapshot: toJson(snapshot),
        createdById: actor.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.notifications.template_restored",
        entityType: "NotificationTemplate",
        entityId: existing.id,
        nextState: { restoredFromVersion: rev.version, newVersion: nextVersion },
      },
    });

    return row;
  });

  return {
    id: updated.id,
    version: updated.version,
    publishedVersion: updated.publishedVersion,
  };
}

export async function sendAuthorizedTemplateTest(
  actor: AuthorizationActor | null,
  templateId: string,
  recipientEmail: string
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_system_settings");

  const existing = await prisma.notificationTemplate.findUnique({
    where: { id: templateId },
  });
  if (!existing) throw new PropertyNotFoundError("Notification template not found.");

  const sampleVars: Record<string, string> = {
    recipientName: "Authorized Admin Tester",
    propertyTitle: "Sea-Facing 4 BHK Sky Villa in Worli",
    propertyReference: "BHM-MUM-1042",
    propertyLocation: "Worli, Mumbai",
    leadReference: "LEAD-8821",
    enquirySenderName: "Aarav Mehta",
    agencyName: "Apex Crest Realty LLP",
    roleLabel: "Senior Portfolio Manager",
    siteVisitDate: "24 Nov 2026",
    siteVisitTime: "11:30 AM",
    followUpDueDate: "20 Nov 2026, 04:00 PM",
    supportTicketRef: "TKT-2026-901",
    savedSearchName: "3 BHK in Bandra West",
    matchCount: "4",
    moderationReason: "Please upload a high-resolution exterior photograph.",
    actionUrl: "/dashboard",
  };

  const rendered = renderBrandedNotificationEmail({
    subjectTemplate: `[TEST] ${existing.subject ?? existing.name}`,
    headingTemplate: existing.heading ?? existing.name,
    bodyTemplate: existing.bodyTemplate,
    ctaLabel: existing.ctaLabel,
    ctaUrl: existing.ctaUrlTemplate,
    variables: sampleVars,
  });

  const delivery = await deliverCrmNotificationEmail({
    to: recipientEmail.trim(),
    subject: rendered.subject,
    heading: existing.heading ?? existing.name,
    body: rendered.text,
    actionUrl: rendered.actionUrl,
    actionLabel: existing.ctaLabel ?? "Open Dashboard",
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "admin.notifications.template_test_dispatched",
      entityType: "NotificationTemplate",
      entityId: existing.id,
      nextState: {
        status: delivery.status,
        maskedRecipient: maskRecipientIdentifier(recipientEmail),
      },
    },
  });

  return {
    deliveryStatus: delivery.status,
    providerMessageId: delivery.providerMessageId,
    error: delivery.error,
    renderedPreview: rendered,
  };
}

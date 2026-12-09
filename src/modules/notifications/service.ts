import type {
  NotificationCategory,
  NotificationChannel,
  NotificationPriority,
  NotificationType,
  Prisma,
  PrismaClient,
} from "@/lib/db/types";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";
import {
  DEFAULT_NOTIFICATION_TEMPLATES,
  interpolateTemplateSafe,
  NOTIFICATION_EVENT_REGISTRY,
} from "@/modules/notifications/event-registry";
import { isDemoOrReservedRecipient } from "@/modules/notifications/providers";
import {
  isSafeNotificationActionUrl,
  notificationCenterQuerySchema,
  notificationPreferenceUpdateSchema,
  type NotificationEventKey,
  type NotificationPreferenceUpdateInput,
  type NotificationsCmsConfigInput,
} from "@/validations/notifications";

export interface NotificationItemDto {
  id: string;
  type: NotificationType;
  eventKey?: string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
  title: string;
  body: string;
  actionUrl: string | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  isDemo?: boolean;
  metadata: Record<string, unknown> | null;
  readAt: string | null;
  archivedAt?: string | null;
  createdAt: string;
}

export interface CreateUserNotificationInput {
  userId: string;
  type: NotificationType;
  eventKey?: string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
  title: string;
  body: string;
  actionUrl?: string | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  organizationId?: string | null;
  idempotencyKey?: string | null;
  isDemo?: boolean;
  metadata?: Record<string, unknown> | null;
  tx?: Prisma.TransactionClient | PrismaClient;
}

function mapLegacyTypeToCategory(type: NotificationType): NotificationCategory {
  switch (type) {
    case "ENQUIRY_RECEIVED":
      return "ENQUIRIES";
    case "LEAD_ASSIGNED":
      return "LEADS";
    case "SITE_VISIT_UPDATE":
      return "SITE_VISITS";
    case "FOLLOW_UP_REMINDER":
      return "FOLLOW_UPS";
    case "LISTING_MODERATION":
      return "PROPERTIES";
    case "PRICE_ALERT":
    case "SAVED_SEARCH_ALERT":
      return "SAVED_SEARCHES";
    case "SUPPORT_UPDATE":
      return "SUPPORT";
    case "AGENCY_UPDATE":
      return "AGENCY";
    case "SECURITY_ALERT":
    case "SUBSCRIPTION_BILLING":
      return "ACCOUNT";
    default:
      return "SYSTEM";
  }
}

export async function isCategoryChannelEnabledForUser(params: {
  userId: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  isEssentialSecurity?: boolean;
  db?: Prisma.TransactionClient | PrismaClient;
}): Promise<boolean> {
  if (params.isEssentialSecurity || params.category === "ACCOUNT") {
    // Essential security & account verification messages cannot be disabled
    return true;
  }

  const client = params.db ?? prisma;
  if (typeof client.userNotificationPreference?.findUnique !== "function") {
    return params.channel === "IN_APP" || params.channel === "EMAIL";
  }

  let pref: Awaited<ReturnType<typeof prisma.userNotificationPreference.findUnique>> = null;
  try {
    pref = await client.userNotificationPreference.findUnique({
      where: { userId: params.userId },
    });
  } catch {
    pref = null;
  }

  if (!pref) {
    // Sensible defaults when user has not customized preferences yet
    if (params.channel === "IN_APP") return true;
    if (params.channel === "EMAIL") return true;
    if (params.channel === "WHATSAPP") {
      return params.category === "ENQUIRIES" || params.category === "SITE_VISITS";
    }
    return false;
  }

  const { category, channel } = params;
  if (category === "PROPERTIES") {
    if (channel === "IN_APP") return pref.inAppProperties ?? true;
    if (channel === "EMAIL") return pref.emailProperties ?? true;
    if (channel === "SMS") return pref.smsProperties ?? false;
    if (channel === "WHATSAPP") return pref.whatsappProperties ?? false;
  }
  if (category === "ENQUIRIES" || category === "LEADS") {
    if (channel === "IN_APP") return pref.inAppEnquiriesLeads ?? true;
    if (channel === "EMAIL") return pref.emailEnquiries ?? true;
    if (channel === "SMS") return pref.smsEnquiriesLeads ?? false;
    if (channel === "WHATSAPP") return pref.whatsappEnquiriesLeads ?? true;
  }
  if (category === "SITE_VISITS") {
    if (channel === "IN_APP") return pref.inAppSiteVisits ?? true;
    if (channel === "EMAIL") return pref.emailSiteVisits ?? true;
    if (channel === "SMS") return pref.smsSiteVisits ?? false;
    if (channel === "WHATSAPP") return pref.whatsappSiteVisits ?? true;
  }
  if (category === "FOLLOW_UPS") {
    if (channel === "IN_APP") return pref.inAppFollowUps ?? true;
    if (channel === "EMAIL") return pref.emailFollowUps ?? true;
    if (channel === "SMS") return pref.smsFollowUps ?? false;
    if (channel === "WHATSAPP") return pref.whatsappFollowUps ?? false;
  }
  if (category === "SAVED_SEARCHES") {
    if ( pref.digestFrequency === "OFF") return false;
    if (channel === "IN_APP") return pref.inAppSavedSearches ?? true;
    if (channel === "EMAIL") return pref.emailSavedSearches ?? true;
    if (channel === "SMS") return pref.smsSavedSearches ?? false;
    if (channel === "WHATSAPP") return pref.whatsappSavedSearches ?? false;
  }
  if (category === "SUPPORT") {
    if (channel === "IN_APP") return pref.inAppSupport ?? true;
    if (channel === "EMAIL") return pref.emailSupport ?? true;
    return false;
  }
  if (category === "AGENCY") {
    if (channel === "IN_APP") return pref.inAppAgency ?? true;
    if (channel === "EMAIL") return pref.emailAgency ?? true;
    return false;
  }

  return channel === "IN_APP" || channel === "EMAIL";
}

export async function createUserNotification(
  input: CreateUserNotificationInput
): Promise<NotificationItemDto | null> {
  if (!isDatabaseConfigured() || !input.userId) return null;
  const client = input.tx ?? prisma;
  if (!client.notification || typeof client.notification.create !== "function") {
    return null;
  }

  const category = input.category ?? mapLegacyTypeToCategory(input.type);
  const priority = input.priority ?? "NORMAL";
  const eventKey = input.eventKey ?? input.type;
  const safeActionUrl = isSafeNotificationActionUrl(input.actionUrl)
    ? (input.actionUrl ?? null)
    : null;

  // Enforce agency membership security: never notify suspended/revoked agency members
  if (
    input.organizationId &&
    typeof client.organizationMembership?.findUnique === "function"
  ) {
    let membership: { status?: string } | null = null;
    try {
      membership = await client.organizationMembership.findUnique({
        where: {
          userId_organizationId: {
            userId: input.userId,
            organizationId: input.organizationId,
          },
        },
        select: { status: true },
      });
    } catch {
      membership = null;
    }
    if (membership && membership.status && membership.status !== "ACTIVE") {
      return null;
    }
  }

  // Check in-app preference
  const allowedInApp = await isCategoryChannelEnabledForUser({
    userId: input.userId,
    category,
    channel: "IN_APP",
    isEssentialSecurity: input.type === "SECURITY_ALERT",
    db: client,
  });
  if (!allowedInApp) {
    return null;
  }

  if (input.idempotencyKey && typeof client.notification.findUnique === "function") {
    let existing: Awaited<ReturnType<typeof prisma.notification.findUnique>> = null;
    try {
      existing = await client.notification.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
    } catch {
      existing = null;
    }
    if (existing) {
      return mapNotificationRowToDto(existing);
    }
  }

  const created = await client.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title.slice(0, 180),
      body: input.body.slice(0, 1000),
      actionUrl: safeActionUrl,
      metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      ...(input.eventKey ? { eventKey } : {}),
      ...(input.category ? { category } : {}),
      ...(input.priority ? { priority } : {}),
      ...(input.relatedEntityType ? { relatedEntityType: input.relatedEntityType } : {}),
      ...(input.relatedEntityId ? { relatedEntityId: input.relatedEntityId } : {}),
      ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      ...(input.isDemo !== undefined ? { isDemo: input.isDemo } : {}),
    },
  });

  if (!created || typeof created !== "object" || !("id" in created)) {
    return null;
  }

  return mapNotificationRowToDto(created);
}

function mapNotificationRowToDto(row: {
  id: string;
  type: NotificationType;
  eventKey?: string;
  category?: NotificationCategory;
  priority?: NotificationPriority;
  title: string;
  body: string;
  actionUrl: string | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  isDemo?: boolean;
  metadata: Prisma.JsonValue;
  readAt: Date | null;
  archivedAt?: Date | null;
  createdAt: Date;
}): NotificationItemDto {
  return {
    id: row.id,
    type: row.type,
    eventKey: row.eventKey ?? row.type,
    category: row.category ?? mapLegacyTypeToCategory(row.type),
    priority: row.priority ?? "NORMAL",
    title: row.title ?? "",
    body: row.body ?? "",
    actionUrl: row.actionUrl ?? null,
    relatedEntityType: row.relatedEntityType ?? null,
    relatedEntityId: row.relatedEntityId ?? null,
    isDemo: Boolean(row.isDemo),
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : null,
    readAt:
      row.readAt instanceof Date
        ? row.readAt.toISOString()
        : typeof row.readAt === "string"
          ? row.readAt
          : null,
    archivedAt:
      row.archivedAt instanceof Date
        ? row.archivedAt.toISOString()
        : typeof row.archivedAt === "string"
          ? row.archivedAt
          : null,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : typeof row.createdAt === "string"
          ? row.createdAt
          : new Date().toISOString(),
  };
}

/**
 * Unified Event-Driven Notification Dispatcher.
 * Resolves event registry definition, checks recipient preferences & agency permissions,
 * creates an in-app notification, and enqueues external outbox jobs without blocking the caller.
 */
export async function dispatchNotificationEvent(input: {
  eventKey: NotificationEventKey;
  recipientUserId?: string | null;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  recipientName?: string | null;
  organizationId?: string | null;
  entityType: string;
  entityId: string;
  idempotencyKey: string;
  actionUrl?: string | null;
  variables?: Record<string, string | number | null | undefined>;
  channels?: readonly NotificationChannel[];
  whatsappOptIn?: boolean;
  isDemo?: boolean;
  tx?: Prisma.TransactionClient | PrismaClient;
}): Promise<{
  inAppNotificationId: string | null;
  enqueuedOutboxKeys: string[];
}> {
  const def = NOTIFICATION_EVENT_REGISTRY[input.eventKey];
  if (!def) {
    throw new PropertyValidationError(`Unsupported notification event key: ${input.eventKey}`);
  }
  if (!isDatabaseConfigured()) {
    return { inAppNotificationId: null, enqueuedOutboxKeys: [] };
  }

  const db = input.tx ?? prisma;
  const requestedChannels = input.channels ?? def.supportedChannels;
  const safeUrl = isSafeNotificationActionUrl(input.actionUrl)
    ? (input.actionUrl ?? "/dashboard")
    : "/dashboard";

  // Lookup recipient details if recipientUserId provided
  let resolvedEmail = input.recipientEmail ?? null;
  let resolvedPhone = input.recipientPhone ?? null;
  let resolvedName = input.recipientName ?? "property25 Member";

  if (input.recipientUserId && typeof db.user?.findUnique === "function") {
    const userRow = await db.user
      .findUnique({
        where: { id: input.recipientUserId },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          status: true,
          deletedAt: true,
        },
      })
      .catch(() => null);

    if (!userRow || userRow.deletedAt || userRow.status === "SUSPENDED" || userRow.status === "DEACTIVATED") {
      return { inAppNotificationId: null, enqueuedOutboxKeys: [] };
    }
    resolvedEmail = resolvedEmail ?? userRow.email;
    resolvedPhone = resolvedPhone ?? userRow.phone;
    resolvedName = input.recipientName ?? userRow.fullName;
  }

  // Enforce agency membership check if scoped to an organization
  if (
    input.organizationId &&
    input.recipientUserId &&
    typeof db.organizationMembership?.findUnique === "function"
  ) {
    const member = await db.organizationMembership
      .findUnique({
        where: {
          userId_organizationId: {
            userId: input.recipientUserId,
            organizationId: input.organizationId,
          },
        },
        select: { status: true },
      })
      .catch(() => null);
    if (member && member.status !== "ACTIVE") {
      return { inAppNotificationId: null, enqueuedOutboxKeys: [] };
    }
  }

  const vars: Record<string, string | number | null | undefined> = {
    recipientName: resolvedName,
    actionUrl: safeUrl,
    ...input.variables,
  };

  // Resolve template from DB or default registry
  const defaultTmpl =
    DEFAULT_NOTIFICATION_TEMPLATES.find((t) => t.templateKey === def.templateKey) ??
    DEFAULT_NOTIFICATION_TEMPLATES[0]!;

  let dbTemplate: {
    subject: string | null;
    heading: string | null;
    bodyTemplate: string;
    ctaLabel: string | null;
    ctaUrlTemplate: string | null;
    publishedVersion: number;
    externalTemplateName: string | null;
  } | null = null;

  if (typeof db.notificationTemplate?.findFirst === "function") {
    dbTemplate = await db.notificationTemplate
      .findFirst({
        where: {
          templateKey: def.templateKey,
          status: "PUBLISHED",
        },
      })
      .catch(() => null);
  }

  const headingTemplate = dbTemplate?.heading || defaultTmpl.heading;
  const subjectTemplate = dbTemplate?.subject || defaultTmpl.subject;
  const bodyTemplate = dbTemplate?.bodyTemplate || defaultTmpl.bodyTemplate;
  const ctaLabel = dbTemplate?.ctaLabel || defaultTmpl.ctaLabel;
  const templateVersion = dbTemplate?.publishedVersion ?? 1;

  const renderedTitle = interpolateTemplateSafe(headingTemplate, vars).slice(0, 180);
  const renderedSubject = interpolateTemplateSafe(subjectTemplate, vars).slice(0, 180);
  const renderedBody = interpolateTemplateSafe(bodyTemplate, vars).slice(0, 1000);

  const isDemo =
    Boolean(input.isDemo) ||
    isDemoOrReservedRecipient({
      email: resolvedEmail,
      phone: resolvedPhone,
      isDemoFlag: input.isDemo,
    });

  let inAppNotificationId: string | null = null;
  if (requestedChannels.includes("IN_APP") && input.recipientUserId) {
    const createdInApp = await createUserNotification({
      userId: input.recipientUserId,
      type: def.legacyType,
      eventKey: def.eventKey,
      category: def.category,
      priority: def.priority,
      title: renderedTitle,
      body: renderedBody,
      actionUrl: safeUrl,
      relatedEntityType: input.entityType,
      relatedEntityId: input.entityId,
      organizationId: input.organizationId ?? null,
      idempotencyKey: `inapp:${input.idempotencyKey}`,
      isDemo,
      metadata: {
        eventKey: def.eventKey,
        templateKey: def.templateKey,
        templateVersion,
      },
      tx: db,
    });
    inAppNotificationId = createdInApp?.id ?? null;
  }

  const enqueuedOutboxKeys: string[] = [];
  const externalChannels = requestedChannels.filter(
    (ch): ch is "EMAIL" | "SMS" | "WHATSAPP" =>
      ch === "EMAIL" || ch === "SMS" || ch === "WHATSAPP"
  );

  for (const channel of externalChannels) {
    if (channel === "EMAIL" && !resolvedEmail) continue;
    if ((channel === "SMS" || channel === "WHATSAPP") && !resolvedPhone) continue;

    let enabled = true;
    if (input.recipientUserId) {
      enabled = await isCategoryChannelEnabledForUser({
        userId: input.recipientUserId,
        category: def.category,
        channel,
        isEssentialSecurity: def.isEssentialSecurity,
        db,
      });
    }

    if (channel === "WHATSAPP" && input.whatsappOptIn === false) {
      enabled = false;
    }

    const outboxKey = `${channel.toLowerCase()}:${input.idempotencyKey}`;
    if (typeof db.notificationOutboxEvent?.upsert === "function") {
      await db.notificationOutboxEvent.upsert({
        where: { idempotencyKey: outboxKey },
        update: {},
        create: {
          idempotencyKey: outboxKey,
          notificationId: inAppNotificationId,
          channel,
          category: def.category,
          priority: def.priority,
          eventType: def.eventKey,
          recipientEmail: channel === "EMAIL" ? resolvedEmail : null,
          recipientPhone:
            channel === "SMS" || channel === "WHATSAPP" ? resolvedPhone : null,
          recipientUserId: input.recipientUserId ?? null,
          entityType: input.entityType,
          entityId: input.entityId,
          templateCode: def.templateKey,
          templateVersion,
          status: enabled ? "PENDING" : "SKIPPED_OPT_OUT",
          lastError: enabled ? null : `Suppressed by user ${channel} preference or opt-out.`,
          processedAt: enabled ? null : new Date(),
          isDemo,
          payload: {
            subject: renderedSubject,
            heading: renderedTitle,
            body: renderedBody,
            actionPath: safeUrl,
            actionLabel: ctaLabel,
            variables: vars,
            whatsappOptIn: input.whatsappOptIn ?? true,
            dltTemplateId: dbTemplate?.externalTemplateName ?? "DLT_1007168900001",
          } as Prisma.InputJsonValue,
        },
      });
      if (enabled) {
        enqueuedOutboxKeys.push(outboxKey);
      }
    }
  }

  return { inAppNotificationId, enqueuedOutboxKeys };
}

/**
 * Lightweight bounded query for the Global Notification Bell & near-real-time stream.
 */
export async function getBellNotificationsSummary(
  actor: AuthorizationActor | null,
  sinceIso?: string | null
): Promise<{
  unreadCount: number;
  latestItems: NotificationItemDto[];
  serverTimestamp: string;
}> {
  if (!actor || !actor.isAuthenticated || !actor.userId || !isDatabaseConfigured()) {
    return {
      unreadCount: 0,
      latestItems: [],
      serverTimestamp: new Date().toISOString(),
    };
  }

  const sinceDate =
    sinceIso && !Number.isNaN(Date.parse(sinceIso)) ? new Date(sinceIso) : null;

  const [unreadCount, rows] = await Promise.all([
    prisma.notification.count({
      where: { userId: actor.userId, readAt: null, archivedAt: null },
    }),
    prisma.notification.findMany({
      where: {
        userId: actor.userId,
        archivedAt: null,
        ...(sinceDate ? { createdAt: { gt: sinceDate } } : {}),
      },
      orderBy: [{ createdAt: "desc" }],
      take: 8,
    }),
  ]);

  return {
    unreadCount,
    latestItems: rows.map(mapNotificationRowToDto),
    serverTimestamp: new Date().toISOString(),
  };
}

/**
 * Full Notification Center query supporting ALL, UNREAD, READ, ARCHIVED, category, search, and date range.
 */
export async function listUserNotifications(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
): Promise<{
  items: NotificationItemDto[];
  totalCount: number;
  unreadCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Authentication is required to access notifications.",
      401,
      "UNAUTHENTICATED"
    );
  }
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      unreadCount: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    };
  }

  const parsed = notificationCenterQuerySchema.safeParse(rawQuery ?? {});
  const query = parsed.success
    ? parsed.data
    : {
        filter: "ALL" as const,
        category: "ALL" as const,
        page: 1,
        pageSize: 25,
      };

  const where: Prisma.NotificationWhereInput = {
    userId: actor.userId,
    ...(query.filter === "ARCHIVED"
      ? { archivedAt: { not: null } }
      : { archivedAt: null }),
    ...(query.filter === "UNREAD" ? { readAt: null } : {}),
    ...(query.filter === "READ" ? { readAt: { not: null } } : {}),
    ...(query.category && query.category !== "ALL"
      ? { category: query.category }
      : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { body: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  if (query.dateFrom || query.dateTo) {
    const createdAtFilter: Prisma.DateTimeFilter = {};
    if (query.dateFrom && !Number.isNaN(Date.parse(query.dateFrom))) {
      createdAtFilter.gte = new Date(query.dateFrom);
    }
    if (query.dateTo && !Number.isNaN(Date.parse(query.dateTo))) {
      createdAtFilter.lte = new Date(query.dateTo);
    }
    where.createdAt = createdAtFilter;
  }

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalCount, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: { userId: actor.userId, readAt: null, archivedAt: null },
    }),
  ]);

  return {
    items: rows.map(mapNotificationRowToDto),
    totalCount,
    unreadCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function markNotificationRead(
  actor: AuthorizationActor | null,
  notificationId: string
): Promise<{ id: string; readAt: string }> {
  const updated = await mutateUserNotificationState(actor, notificationId, "READ");
  return { id: updated.id, readAt: updated.readAt ?? new Date().toISOString() };
}

export async function mutateUserNotificationState(
  actor: AuthorizationActor | null,
  notificationId: string,
  action: "READ" | "UNREAD" | "ARCHIVE" | "UNARCHIVE"
): Promise<NotificationItemDto> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new Error("Database is required.");
  }

  // Strictly scoped to userId so a user can NEVER inspect or mutate another user's notification
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, userId: actor.userId },
  });
  if (!existing) {
    throw new PropertyNotFoundError("Notification was not found.");
  }

  const now = new Date();
  const data: Prisma.NotificationUpdateInput =
    action === "READ"
      ? { readAt: existing.readAt ?? now }
      : action === "UNREAD"
        ? { readAt: null }
        : action === "ARCHIVE"
          ? { archivedAt: now, readAt: existing.readAt ?? now }
          : { archivedAt: null };

  const updated = await prisma.notification.update({
    where: { id: existing.id },
    data,
  });

  return mapNotificationRowToDto(updated);
}

export async function markAllNotificationsRead(
  actor: AuthorizationActor | null
): Promise<{ updatedCount: number }> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    return { updatedCount: 0 };
  }

  const result = await prisma.notification.updateMany({
    where: { userId: actor.userId, readAt: null, archivedAt: null },
    data: { readAt: new Date() },
  });

  return { updatedCount: result.count };
}

export async function getUserNotificationPreferences(
  actor: AuthorizationActor | null
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }

  const defaults: NotificationPreferenceUpdateInput = {
    emailEnquiries: true,
    emailSavedSearches: true,
    productUpdates: false,
    securityAlerts: true,
    inAppProperties: true,
    emailProperties: true,
    smsProperties: false,
    whatsappProperties: false,
    inAppEnquiriesLeads: true,
    smsEnquiriesLeads: false,
    whatsappEnquiriesLeads: true,
    inAppSiteVisits: true,
    emailSiteVisits: true,
    smsSiteVisits: false,
    whatsappSiteVisits: true,
    inAppFollowUps: true,
    emailFollowUps: true,
    smsFollowUps: false,
    whatsappFollowUps: false,
    inAppSavedSearches: true,
    smsSavedSearches: false,
    whatsappSavedSearches: false,
    inAppSupport: true,
    emailSupport: true,
    inAppAgency: true,
    emailAgency: true,
    digestFrequency: "DAILY",
    quietHoursEnabled: false,
    quietHoursStart: "22:00",
    quietHoursEnd: "08:00",
    timezone: "Asia/Kolkata",
    preferredLocale: "en-IN",
    marketingOptIn: false,
  };

  if (!isDatabaseConfigured()) return defaults;

  const row = await prisma.userNotificationPreference.findUnique({
    where: { userId: actor.userId },
  });
  if (!row) return defaults;

  return {
    emailEnquiries: row.emailEnquiries,
    emailSavedSearches: row.emailSavedSearches,
    productUpdates: row.productUpdates,
    securityAlerts: true as const,
    inAppProperties: row.inAppProperties,
    emailProperties: row.emailProperties,
    smsProperties: row.smsProperties,
    whatsappProperties: row.whatsappProperties,
    inAppEnquiriesLeads: row.inAppEnquiriesLeads,
    smsEnquiriesLeads: row.smsEnquiriesLeads,
    whatsappEnquiriesLeads: row.whatsappEnquiriesLeads,
    inAppSiteVisits: row.inAppSiteVisits,
    emailSiteVisits: row.emailSiteVisits,
    smsSiteVisits: row.smsSiteVisits,
    whatsappSiteVisits: row.whatsappSiteVisits,
    inAppFollowUps: row.inAppFollowUps,
    emailFollowUps: row.emailFollowUps,
    smsFollowUps: row.smsFollowUps,
    whatsappFollowUps: row.whatsappFollowUps,
    inAppSavedSearches: row.inAppSavedSearches,
    smsSavedSearches: row.smsSavedSearches,
    whatsappSavedSearches: row.whatsappSavedSearches,
    inAppSupport: row.inAppSupport,
    emailSupport: row.emailSupport,
    inAppAgency: row.inAppAgency,
    emailAgency: row.emailAgency,
    digestFrequency: row.digestFrequency,
    quietHoursEnabled: row.quietHoursEnabled,
    quietHoursStart: row.quietHoursStart,
    quietHoursEnd: row.quietHoursEnd,
    timezone: row.timezone,
    preferredLocale: (row.preferredLocale === "hi-IN" ? "hi-IN" : "en-IN") as "en-IN" | "hi-IN",
    marketingOptIn: row.marketingOptIn,
  };
}

export async function updateUserNotificationPreferences(
  actor: AuthorizationActor | null,
  rawInput: unknown
): Promise<NotificationPreferenceUpdateInput> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  const input = notificationPreferenceUpdateSchema.parse(rawInput);
  if (!isDatabaseConfigured()) {
    return { ...input, securityAlerts: true };
  }

  const saved = await prisma.$transaction(async (tx) => {
    const updated = await tx.userNotificationPreference.upsert({
      where: { userId: actor.userId! },
      create: {
        userId: actor.userId!,
        ...input,
        securityAlerts: true,
        productUpdates: input.marketingOptIn ?? input.productUpdates ?? false,
      },
      update: {
        ...input,
        securityAlerts: true,
        ...(input.marketingOptIn !== undefined
          ? { productUpdates: input.marketingOptIn }
          : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "account.notification_preferences.updated",
        entityType: "UserNotificationPreference",
        entityId: updated.id,
        nextState: input as unknown as Prisma.InputJsonValue,
      },
    });

    return updated;
  });

  return {
    emailEnquiries: saved.emailEnquiries,
    emailSavedSearches: saved.emailSavedSearches,
    productUpdates: saved.productUpdates,
    securityAlerts: true,
    inAppProperties: saved.inAppProperties,
    emailProperties: saved.emailProperties,
    smsProperties: saved.smsProperties,
    whatsappProperties: saved.whatsappProperties,
    inAppEnquiriesLeads: saved.inAppEnquiriesLeads,
    smsEnquiriesLeads: saved.smsEnquiriesLeads,
    whatsappEnquiriesLeads: saved.whatsappEnquiriesLeads,
    inAppSiteVisits: saved.inAppSiteVisits,
    emailSiteVisits: saved.emailSiteVisits,
    smsSiteVisits: saved.smsSiteVisits,
    whatsappSiteVisits: saved.whatsappSiteVisits,
    inAppFollowUps: saved.inAppFollowUps,
    emailFollowUps: saved.emailFollowUps,
    smsFollowUps: saved.smsFollowUps,
    whatsappFollowUps: saved.whatsappFollowUps,
    inAppSavedSearches: saved.inAppSavedSearches,
    smsSavedSearches: saved.smsSavedSearches,
    whatsappSavedSearches: saved.whatsappSavedSearches,
    inAppSupport: saved.inAppSupport,
    emailSupport: saved.emailSupport,
    inAppAgency: saved.inAppAgency,
    emailAgency: saved.emailAgency,
    digestFrequency: saved.digestFrequency,
    quietHoursEnabled: saved.quietHoursEnabled,
    quietHoursStart: saved.quietHoursStart,
    quietHoursEnd: saved.quietHoursEnd,
    timezone: saved.timezone,
    preferredLocale: saved.preferredLocale as "en-IN" | "hi-IN",
    marketingOptIn: saved.marketingOptIn,
  };
}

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

export async function getNotificationsCmsConfig(): Promise<NotificationsCmsConfigInput> {
  if (!isDatabaseConfigured() || typeof prisma.cmsPage?.findUnique !== "function") {
    return DEFAULT_NOTIFICATIONS_CMS_CONFIG;
  }

  try {
    const page = await prisma.cmsPage.findUnique({
      where: { slug: "notifications" },
      include: { sections: { orderBy: { sortOrder: "asc" } } },
    });
    if (!page) return DEFAULT_NOTIFICATIONS_CMS_CONFIG;

    const sec = page.sections.find((s) => s.type === "NOTIFICATIONS_CONFIG");
    if (sec && sec.payload && typeof sec.payload === "object") {
      const p = sec.payload as Record<string, unknown>;
      return {
        centerTitle: String(p.centerTitle ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.centerTitle),
        centerSubtitle: String(
          p.centerSubtitle ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.centerSubtitle
        ),
        emptyStateTitle: String(
          p.emptyStateTitle ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.emptyStateTitle
        ),
        emptyStateBody: String(
          p.emptyStateBody ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.emptyStateBody
        ),
        preferencesIntro: String(
          p.preferencesIntro ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.preferencesIntro
        ),
        essentialNoticeText: String(
          p.essentialNoticeText ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.essentialNoticeText
        ),
        emailBrandHeaderTitle: String(
          p.emailBrandHeaderTitle ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.emailBrandHeaderTitle
        ),
        emailBrandPrimaryColor: String(
          p.emailBrandPrimaryColor ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.emailBrandPrimaryColor
        ),
        emailBrandFooterText: String(
          p.emailBrandFooterText ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.emailBrandFooterText
        ),
        emailSupportHref: String(
          p.emailSupportHref ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.emailSupportHref
        ),
        reminderGuidanceText: String(
          p.reminderGuidanceText ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.reminderGuidanceText
        ),
        securityGuidanceText: String(
          p.securityGuidanceText ?? DEFAULT_NOTIFICATIONS_CMS_CONFIG.securityGuidanceText
        ),
      };
    }
  } catch {
    // Fallback to default config
  }

  return DEFAULT_NOTIFICATIONS_CMS_CONFIG;
}

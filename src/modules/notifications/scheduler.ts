import type { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { dispatchNotificationEvent } from "@/modules/notifications/service";

/**
 * Cancels all pending scheduled reminders for a given entity (e.g., when a SiteVisit is cancelled or rescheduled,
 * or when a LeadFollowUp is completed/cancelled).
 */
export async function cancelObsoleteScheduledReminders(params: {
  relatedEntityType: "SiteVisit" | "LeadFollowUp" | "Property" | "SavedSearch";
  relatedEntityId: string;
  reason: string;
  tx?: Prisma.TransactionClient;
}): Promise<{ cancelledCount: number }> {
  if (!isDatabaseConfigured()) return { cancelledCount: 0 };
  const db = params.tx ?? prisma;
  if (typeof db.scheduledReminder?.updateMany !== "function") {
    return { cancelledCount: 0 };
  }

  const res = await db.scheduledReminder.updateMany({
    where: {
      relatedEntityType: params.relatedEntityType,
      relatedEntityId: params.relatedEntityId,
      status: "SCHEDULED",
    },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancellationReason: params.reason,
    },
  });

  return { cancelledCount: res.count };
}

/**
 * Schedules persistent reminders for a confirmed/rescheduled SiteVisit after cancelling any obsolete ones.
 */
export async function scheduleSiteVisitReminders(params: {
  siteVisitId: string;
  visitorUserId?: string | null;
  assignedAgentId?: string | null;
  propertyTitle: string;
  propertyLocation?: string | null;
  scheduledAt: Date;
  isDemo?: boolean;
  tx?: Prisma.TransactionClient;
}): Promise<{ scheduledCount: number }> {
  if (!isDatabaseConfigured()) return { scheduledCount: 0 };
  const db = params.tx ?? prisma;
  if (typeof db.scheduledReminder?.upsert !== "function") {
    return { scheduledCount: 0 };
  }

  // First invalidate any prior reminders for this site visit
  await cancelObsoleteScheduledReminders({
    relatedEntityType: "SiteVisit",
    relatedEntityId: params.siteVisitId,
    reason: "Superseded by updated site visit schedule",
    tx: params.tx,
  });

  const recipients = Array.from(
    new Set([params.visitorUserId, params.assignedAgentId].filter(Boolean) as string[])
  );
  if (recipients.length === 0) return { scheduledCount: 0 };

  const visitTimeMs = params.scheduledAt.getTime();
  const twentyFourHoursBefore = new Date(visitTimeMs - 24 * 3600 * 1000);
  const twoHoursBefore = new Date(visitTimeMs - 2 * 3600 * 1000);
  const now = new Date();

  const dateFormatted = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(params.scheduledAt);
  const timeFormatted = new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(params.scheduledAt);

  let scheduledCount = 0;

  for (const recipientUserId of recipients) {
    const intervals = [
      {
        type: "SITE_VISIT_UPCOMING_24H",
        at: twentyFourHoursBefore > now ? twentyFourHoursBefore : now,
      },
      {
        type: "SITE_VISIT_DAY_OF_2H",
        at: twoHoursBefore > now ? twoHoursBefore : now,
      },
    ];

    for (const interval of intervals) {
      const idempotencyKey = `visit-rem:${params.siteVisitId}:${recipientUserId}:${interval.type}:${params.scheduledAt.toISOString()}`;
      await db.scheduledReminder.upsert({
        where: { idempotencyKey },
        update: {
          scheduledAt: interval.at,
          status: "SCHEDULED",
          cancelledAt: null,
          cancellationReason: null,
        },
        create: {
          idempotencyKey,
          reminderType: interval.type,
          recipientUserId,
          relatedEntityType: "SiteVisit",
          relatedEntityId: params.siteVisitId,
          scheduledAt: interval.at,
          timezone: "Asia/Kolkata",
          status: "SCHEDULED",
          isDemo: Boolean(params.isDemo),
          payload: {
            propertyTitle: params.propertyTitle,
            propertyLocation: params.propertyLocation ?? "India",
            siteVisitDate: dateFormatted,
            siteVisitTime: timeFormatted,
          } as Prisma.InputJsonValue,
        },
      });
      scheduledCount += 1;
    }
  }

  return { scheduledCount };
}

/**
 * Schedules a persistent reminder for a LeadFollowUp.
 */
export async function scheduleLeadFollowUpReminder(params: {
  followUpId: string;
  leadId: string;
  assignedToUserId: string;
  propertyTitle: string;
  leadReference: string;
  dueAt: Date;
  isDemo?: boolean;
  tx?: Prisma.TransactionClient;
}): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const db = params.tx ?? prisma;
  if (typeof db.scheduledReminder?.upsert !== "function") return;

  await cancelObsoleteScheduledReminders({
    relatedEntityType: "LeadFollowUp",
    relatedEntityId: params.followUpId,
    reason: "Superseded by updated follow-up schedule",
    tx: params.tx,
  });

  const dueFormatted = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(params.dueAt);

  const idempotencyKey = `followup-rem:${params.followUpId}:${params.dueAt.toISOString()}`;
  await db.scheduledReminder.upsert({
    where: { idempotencyKey },
    update: {
      scheduledAt: params.dueAt,
      status: "SCHEDULED",
      cancelledAt: null,
    },
    create: {
      idempotencyKey,
      reminderType: "FOLLOW_UP_DUE",
      recipientUserId: params.assignedToUserId,
      relatedEntityType: "LeadFollowUp",
      relatedEntityId: params.followUpId,
      scheduledAt: params.dueAt,
      timezone: "Asia/Kolkata",
      status: "SCHEDULED",
      isDemo: Boolean(params.isDemo),
      payload: {
        leadId: params.leadId,
        propertyTitle: params.propertyTitle,
        leadReference: params.leadReference,
        followUpDueDate: dueFormatted,
      } as Prisma.InputJsonValue,
    },
  });
}

/**
 * Processes due ScheduledReminder records.
 * Immediately re-verifies live entity state before dispatch so cancelled/completed appointments NEVER fire.
 */
export async function processDueScheduledReminders(limit = 30): Promise<{
  checked: number;
  dispatched: number;
  skippedObsolete: number;
}> {
  if (!isDatabaseConfigured() || typeof prisma.scheduledReminder?.findMany !== "function") {
    return { checked: 0, dispatched: 0, skippedObsolete: 0 };
  }

  const now = new Date();
  const dueRows = await prisma.scheduledReminder.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: now },
    },
    orderBy: [{ scheduledAt: "asc" }],
    take: limit,
  });

  let dispatched = 0;
  let skippedObsolete = 0;

  for (const row of dueRows) {
    const claimed = await prisma.scheduledReminder.updateMany({
      where: { id: row.id, status: "SCHEDULED" },
      data: { status: "PROCESSING" },
    });
    if (claimed.count !== 1) continue;

    const payload = (row.payload ?? {}) as Record<string, unknown>;

    if (row.relatedEntityType === "SiteVisit") {
      const visit = await prisma.siteVisit.findUnique({
        where: { id: row.relatedEntityId },
        include: {
          property: { select: { title: true, publicLocationSummary: true } },
        },
      });

      if (
        !visit ||
        (visit.status !== "CONFIRMED" && visit.status !== "RESCHEDULED") ||
        visit.cancelledAt !== null
      ) {
        await prisma.scheduledReminder.update({
          where: { id: row.id },
          data: {
            status: "SKIPPED_OBSOLETE",
            processedAt: new Date(),
            cancellationReason: "Site visit is no longer in CONFIRMED/RESCHEDULED state.",
          },
        });
        skippedObsolete += 1;
        continue;
      }

      await dispatchNotificationEvent({
        eventKey: "SITE_VISIT_REMINDER",
        recipientUserId: row.recipientUserId,
        entityType: "SiteVisit",
        entityId: visit.id,
        idempotencyKey: `rem-dispatch:${row.id}`,
        actionUrl:
          visit.visitorId === row.recipientUserId
            ? "/dashboard/buyer/enquiries"
            : "/dashboard/broker/leads",
        isDemo: row.isDemo,
        variables: {
          propertyTitle:
            visit.property?.title ?? String(payload.propertyTitle ?? "Scheduled Property"),
          propertyLocation:
            visit.property?.publicLocationSummary ??
            String(payload.propertyLocation ?? "India"),
          siteVisitDate: String(payload.siteVisitDate ?? "Upcoming"),
          siteVisitTime: String(payload.siteVisitTime ?? "IST"),
        },
      });

      await prisma.scheduledReminder.update({
        where: { id: row.id },
        data: { status: "DISPATCHED", processedAt: new Date() },
      });
      dispatched += 1;
    } else if (row.relatedEntityType === "LeadFollowUp") {
      const followUp = await prisma.leadFollowUp.findUnique({
        where: { id: row.relatedEntityId },
        include: {
          lead: {
            include: {
              property: { select: { title: true, referenceCode: true } },
            },
          },
        },
      });

      if (!followUp || followUp.status !== "PENDING" || followUp.completedAt !== null) {
        await prisma.scheduledReminder.update({
          where: { id: row.id },
          data: {
            status: "SKIPPED_OBSOLETE",
            processedAt: new Date(),
            cancellationReason: "Follow-up is already completed or cancelled.",
          },
        });
        skippedObsolete += 1;
        continue;
      }

      await dispatchNotificationEvent({
        eventKey: "FOLLOW_UP_DUE",
        recipientUserId: row.recipientUserId,
        entityType: "LeadFollowUp",
        entityId: followUp.id,
        idempotencyKey: `rem-dispatch:${row.id}`,
        actionUrl: `/dashboard/broker/leads/${followUp.leadId}`,
        isDemo: row.isDemo,
        variables: {
          propertyTitle:
            followUp.lead.property?.title ??
            String(payload.propertyTitle ?? "Property Lead"),
          leadReference:
            followUp.lead.property?.referenceCode ??
            String(payload.leadReference ?? followUp.leadId.slice(0, 8)),
          followUpDueDate: String(payload.followUpDueDate ?? "Now"),
        },
      });

      await prisma.scheduledReminder.update({
        where: { id: row.id },
        data: { status: "DISPATCHED", processedAt: new Date() },
      });
      dispatched += 1;
    } else {
      await prisma.scheduledReminder.update({
        where: { id: row.id },
        data: { status: "DISPATCHED", processedAt: new Date() },
      });
      dispatched += 1;
    }
  }

  return { checked: dueRows.length, dispatched, skippedObsolete };
}

/**
 * Evaluates active SavedSearch criteria against newly published ACTIVE properties.
 * Uses SavedSearchAlertMatch unique constraint to guarantee the same user is never notified twice
 * for the same unchanged property.
 */
export async function evaluateSavedSearchAlerts(limit = 20): Promise<{
  evaluatedSearches: number;
  alertsSent: number;
  newMatchesRecorded: number;
}> {
  if (
    !isDatabaseConfigured() ||
    typeof prisma.savedSearch?.findMany !== "function" ||
    typeof prisma.savedSearchAlertMatch?.findMany !== "function"
  ) {
    return { evaluatedSearches: 0, alertsSent: 0, newMatchesRecorded: 0 };
  }

  const activeSearches = await prisma.savedSearch.findMany({
    where: {
      isActive: true,
      alertFrequency: { not: "OFF" },
    },
    take: limit,
    orderBy: [{ updatedAt: "desc" }],
  });

  let alertsSent = 0;
  let newMatchesRecorded = 0;

  for (const search of activeSearches) {
    const alreadyMatched = await prisma.savedSearchAlertMatch.findMany({
      where: { savedSearchId: search.id },
      select: { propertyId: true },
    });
    const excludedIds = alreadyMatched.map((m) => m.propertyId);

    const whereProp: Prisma.PropertyWhereInput = {
      status: "ACTIVE",
      deletedAt: null,
      transactionType: search.transactionType,
      ...(excludedIds.length > 0 ? { id: { notIn: excludedIds } } : {}),
      ...(search.locationSlug
        ? {
            location: {
              OR: [
                { city: { contains: search.locationSlug, mode: "insensitive" } },
                { slug: { contains: search.locationSlug, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    };

    const matchingProps = await prisma.property.findMany({
      where: whereProp,
      select: { id: true, title: true, price: true },
      take: 10,
      orderBy: [{ publishedAt: "desc" }],
    });

    if (matchingProps.length === 0) continue;

    for (const prop of matchingProps) {
      await prisma.savedSearchAlertMatch
        .upsert({
          where: {
            savedSearchId_propertyId: {
              savedSearchId: search.id,
              propertyId: prop.id,
            },
          },
          update: {},
          create: {
            savedSearchId: search.id,
            userId: search.userId,
            propertyId: prop.id,
            matchedPrice: prop.price,
          },
        })
        .catch(() => null);
      newMatchesRecorded += 1;
    }

    await prisma.savedSearch.update({
      where: { id: search.id },
      data: { lastNotifiedAt: new Date() },
    });

    await dispatchNotificationEvent({
      eventKey: "SAVED_SEARCH_DIGEST",
      recipientUserId: search.userId,
      entityType: "SavedSearch",
      entityId: search.id,
      idempotencyKey: `saved-search:${search.id}:${matchingProps.map((p) => p.id).sort().join(",")}`,
      actionUrl: search.serializedQuery || "/search?intent=buy",
      variables: {
        savedSearchName: search.name,
        matchCount: matchingProps.length,
      },
    });
    alertsSent += 1;
  }

  return {
    evaluatedSearches: activeSearches.length,
    alertsSent,
    newMatchesRecorded,
  };
}

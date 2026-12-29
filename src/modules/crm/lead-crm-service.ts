import { Prisma } from "@/lib/db/types";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  getBrokerAgencyContext,
  isAgencyManagerRole,
  requireVerifiedBrokerOrOnboardingUser,
} from "@/modules/agency/service";
import {
  enqueueOutboxEvents,
  processNotificationOutboxBatch,
  type OutboxEnqueueInput,
} from "@/modules/crm/notifications-outbox";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import {
  cancelObsoleteScheduledReminders,
  scheduleLeadFollowUpReminder,
  scheduleSiteVisitReminders,
} from "@/modules/notifications/scheduler";
import { createUserNotification } from "@/modules/notifications/service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  ALLOWED_LEAD_STATUS_TRANSITIONS,
  BUYER_SAFE_STATUS_LABELS,
  brokerLeadFilterSchema,
  brokerSiteVisitCreateSchema,
  followUpCreateSchema,
  followUpUpdateSchema,
  leadAssignSchema,
  leadBulkAssignSchema,
  leadNoteCreateSchema,
  leadNoteUpdateSchema,
  leadPriorityUpdateSchema,
  leadQualificationUpdateSchema,
  leadStatusUpdateSchema,
  siteVisitRespondSchema,
  type LeadStatusValue,
  type SiteVisitStatusValue,
} from "@/validations/crm";

function getIstDayBoundsUtc(reference = new Date()): { start: Date; end: Date } {
  const istOffsetMs = 330 * 60_000;
  const istNow = new Date(reference.getTime() + istOffsetMs);
  const startIst = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate(),
    0,
    0,
    0,
    0
  );
  const startUtc = new Date(startIst - istOffsetMs);
  const endUtc = new Date(startUtc.getTime() + 86_400_000 - 1);
  return { start: startUtc, end: endUtc };
}

/** Tenant scope shared by every broker CRM read: own, assigned and (for managers) agency leads. */
export async function resolveBrokerScopeWhere(actor: AuthorizationActor | null): Promise<{
  user: Awaited<ReturnType<typeof requireVerifiedBrokerOrOnboardingUser>>;
  agency: Awaited<ReturnType<typeof getBrokerAgencyContext>>;
  canManageAgency: boolean;
  isViewerStaff: boolean;
  whereScope: Prisma.LeadWhereInput;
}> {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const agency = await getBrokerAgencyContext(actor);

  const canManageAgency = Boolean(
    agency && isAgencyManagerRole(agency.callerMembership.role) && agency.status !== "SUSPENDED"
  );
  const isViewerStaff = Boolean(agency && agency.callerMembership.role === "STAFF");
  const isManagerOrViewer = Boolean(
    agency && (isAgencyManagerRole(agency.callerMembership.role) || agency.callerMembership.role === "STAFF")
  );

  // Multi-tenant isolation: agency-scoped assigned leads require active membership in that same organization.
  const activeAgencyOrNullFilter: Prisma.LeadWhereInput = agency
    ? { OR: [{ organizationId: agency.id }, { organizationId: null }] }
    : { organizationId: null };

  const orConditions: Prisma.LeadWhereInput[] = [
    { advertiserUserId: user.id },
    { AND: [{ assignedAgentId: user.id }, activeAgencyOrNullFilter] },
    { property: { OR: [{ ownerId: user.id }, { listedById: user.id }], deletedAt: null } },
    {
      AND: [
        activeAgencyOrNullFilter,
        {
          enquiry: {
            assignments: {
              some: {
                assignedToUserId: user.id,
                isActive: true,
                ...(agency ? { organizationId: agency.id } : {}),
              },
            },
          },
        },
      ],
    },
  ];

  if (agency && isManagerOrViewer) {
    orConditions.push({ organizationId: agency.id });
    orConditions.push({ property: { organizationId: agency.id, deletedAt: null } });
  }

  return {
    user,
    agency,
    canManageAgency,
    isViewerStaff,
    whereScope: { OR: orConditions },
  };
}

async function requireLeadAccess(
  actor: AuthorizationActor | null,
  leadId: string,
  options?: { requireWrite?: boolean; requireManager?: boolean }
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const agency = await getBrokerAgencyContext(actor);

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      enquiry: {
        include: {
          assignments: { where: { isActive: true }, take: 5 },
          consents: { select: { purpose: true, granted: true, consentTextVersion: true, capturedAt: true } },
        },
      },
      property: {
        select: {
          id: true,
          slug: true,
          referenceCode: true,
          title: true,
          price: true,
          priceFrequency: true,
          ownerId: true,
          listedById: true,
          organizationId: true,
          status: true,
          location: { select: { city: true, locality: true, state: true } },
          media: {
            where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: { url: true },
          },
        },
      },
      organization: { select: { id: true, name: true, status: true } },
      assignedAgent: { select: { id: true, fullName: true, email: true } },
      advertiserUser: { select: { id: true, fullName: true } },
    },
  });

  if (!lead) {
    throw new PropertyNotFoundError("Lead record was not found.");
  }

  const isSuper = actor!.roles.includes("SUPER_ADMIN");
  const isOwnerOrCreator =
    lead.advertiserUserId === user.id ||
    lead.property?.ownerId === user.id ||
    lead.property?.listedById === user.id;
  const isSameOrg = Boolean(
    lead.organizationId && agency && agency.id === lead.organizationId
  );
  const canManageThisOrg = Boolean(
    isSameOrg && agency && isAgencyManagerRole(agency.callerMembership.role)
  );
  const isViewerThisOrg = Boolean(
    isSameOrg && agency && agency.callerMembership.role === "STAFF"
  );
  // Phase 09 Multi-Tenant Data Isolation: if lead belongs to an agency organization,
  // an assigned agent MUST currently hold active membership inside that exact organization.
  const isAssignedAgent =
    (!lead.organizationId || isSameOrg) &&
    (lead.assignedAgentId === user.id ||
      lead.enquiry.assignments.some((a) => a.isActive && a.assignedToUserId === user.id));

  const canRead =
    isSuper || isOwnerOrCreator || canManageThisOrg || isViewerThisOrg || isAssignedAgent;

  if (!canRead) {
    throw new AuthorizationError(
      "You do not have permission to view this lead.",
      403,
      "FORBIDDEN"
    );
  }

  if (options?.requireWrite) {
    if (isViewerThisOrg && !isSuper) {
      throw new AuthorizationError(
        "Read-only agency viewers cannot modify CRM leads, notes, or visits.",
        403,
        "FORBIDDEN"
      );
    }
    if (lead.organization?.status === "SUSPENDED" && !isSuper) {
      throw new AuthorizationError(
        "This agency organization is currently suspended from CRM mutations.",
        403,
        "FORBIDDEN"
      );
    }
  }

  if (options?.requireManager) {
    const allowedManager =
      isSuper ||
      (lead.organizationId ? canManageThisOrg : isOwnerOrCreator);
    if (!allowedManager) {
      throw new AuthorizationError(
        "Only Agency Owners, Admins, or Managers can assign leads across the team.",
        403,
        "FORBIDDEN"
      );
    }
  }

  return {
    user,
    agency,
    lead,
    canEdit:
      isSuper ||
      (!isViewerThisOrg && lead.organization?.status !== "SUSPENDED" && (isOwnerOrCreator || canManageThisOrg || isAssignedAgent)),
    canAssign:
      isSuper ||
      (Boolean(lead.organizationId) && canManageThisOrg && lead.organization?.status !== "SUSPENDED"),
  };
}

export async function listBrokerCrmLeads(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  const query = brokerLeadFilterSchema.parse(rawQuery ?? {});
  const { agency, canManageAgency, isViewerStaff, whereScope } =
    await resolveBrokerScopeWhere(actor);

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: 0,
      statusCounts: {} as Record<string, number>,
      dueSummary: { overdue: 0, dueToday: 0, unassigned: 0 },
      canManageAgency,
      isViewerStaff,
      agencyName: agency?.name ?? null,
    };
  }

  const now = new Date();
  const istToday = getIstDayBoundsUtc(now);
  const filters: Prisma.LeadWhereInput[] = [whereScope];

  if (query.status !== "ALL") filters.push({ status: query.status });
  if (query.priority !== "ALL") filters.push({ priority: query.priority });
  if (query.propertyId && query.propertyId !== "ALL") {
    filters.push({ propertyId: query.propertyId });
  }
  if (query.city?.trim()) {
    filters.push({
      property: { location: { city: { contains: query.city.trim(), mode: "insensitive" } } },
    });
  }
  if (query.assignedToUserId && query.assignedToUserId !== "ALL") {
    if (query.assignedToUserId === "__UNASSIGNED__") {
      filters.push({ assignedAgentId: null });
    } else {
      filters.push({ assignedAgentId: query.assignedToUserId });
    }
  }
  if (query.source?.trim() && query.source !== "ALL") {
    filters.push({ source: { contains: query.source.trim(), mode: "insensitive" } });
  }
  if (query.followUpFilter === "OVERDUE") {
    filters.push({ nextFollowUpAt: { lt: now } });
  } else if (query.followUpFilter === "DUE_TODAY") {
    filters.push({ nextFollowUpAt: { gte: istToday.start, lte: istToday.end } });
  } else if (query.followUpFilter === "UPCOMING") {
    filters.push({ nextFollowUpAt: { gt: istToday.end } });
  }
  if (query.dateFrom) {
    const d = new Date(query.dateFrom);
    if (!Number.isNaN(d.getTime())) filters.push({ createdAt: { gte: d } });
  }
  if (query.dateTo) {
    const d = new Date(query.dateTo);
    if (!Number.isNaN(d.getTime())) filters.push({ createdAt: { lte: d } });
  }
  if (query.q?.trim()) {
    const s = query.q.trim();
    filters.push({
      OR: [
        { enquiry: { guestName: { contains: s, mode: "insensitive" } } },
        { enquiry: { guestEmail: { contains: s, mode: "insensitive" } } },
        { enquiry: { guestPhone: { contains: s, mode: "insensitive" } } },
        { property: { title: { contains: s, mode: "insensitive" } } },
        { property: { referenceCode: { contains: s, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.LeadWhereInput = { AND: filters };
  const skip = (query.page - 1) * query.pageSize;

  const [rows, totalCount, statusGroups, overdueCount, dueTodayCount, unassignedCount] =
    await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: [{ lastActivityAt: "desc" }],
        skip,
        take: query.pageSize,
        include: {
          enquiry: {
            select: {
              id: true,
              guestName: true,
              guestEmail: true,
              guestPhone: true,
              intent: true,
              preferredContactMethod: true,
              preferredCallbackTime: true,
              message: true,
              createdAt: true,
            },
          },
          property: {
            select: {
              id: true,
              slug: true,
              referenceCode: true,
              title: true,
              price: true,
              priceFrequency: true,
              location: { select: { city: true, locality: true } },
            },
          },
          assignedAgent: { select: { id: true, fullName: true } },
          siteVisits: {
            orderBy: [{ scheduledAt: "asc" }],
            take: 1,
            select: { id: true, status: true, scheduledAt: true },
          },
          _count: { select: { notes: true, followUps: true, siteVisits: true } },
        },
      }),
      prisma.lead.count({ where }),
      prisma.lead.groupBy({
        by: ["status"],
        where: whereScope,
        _count: { _all: true },
      }),
      prisma.lead.count({
        where: { AND: [whereScope, { nextFollowUpAt: { lt: now } }, { status: { notIn: ["CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED", "SPAM"] } }] },
      }),
      prisma.lead.count({
        where: { AND: [whereScope, { nextFollowUpAt: { gte: istToday.start, lte: istToday.end } }] },
      }),
      prisma.lead.count({
        where: { AND: [whereScope, { assignedAgentId: null }] },
      }),
    ]);

  const statusCounts: Record<string, number> = {};
  for (const g of statusGroups) {
    statusCounts[g.status] = g._count._all;
  }

  return {
    // A lead whose enquiry record is gone has nothing to show; it must not take the whole list down.
    items: rows.filter((row) => row.enquiry).map((row) => ({
      id: row.id,
      enquiryId: row.enquiryId,
      contactName: row.enquiry.guestName,
      contactEmail: isViewerStaff ? null : row.enquiry.guestEmail,
      contactPhone: isViewerStaff ? null : row.enquiry.guestPhone,
      intent: row.enquiry.intent,
      preferredContactMethod: row.enquiry.preferredContactMethod,
      preferredCallbackTime: row.enquiry.preferredCallbackTime,
      messagePreview: row.enquiry.message ?? "",
      status: row.status as LeadStatusValue,
      priority: row.priority,
      source: row.source,
      version: row.version,
      nextFollowUpAt: row.nextFollowUpAt?.toISOString() ?? null,
      lastActivityAt: row.lastActivityAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
      assignedAgent: row.assignedAgent
        ? { id: row.assignedAgent.id, fullName: row.assignedAgent.fullName }
        : null,
      property: row.property
        ? {
            id: row.property.id,
            slug: row.property.slug,
            referenceCode: row.property.referenceCode,
            title: row.property.title,
            price: Number(row.property.price.toString()),
            priceFrequency: row.property.priceFrequency,
            city: row.property.location.city,
            locality: row.property.location.locality,
          }
        : null,
      nextVisit: row.siteVisits[0]
        ? {
            id: row.siteVisits[0].id,
            status: row.siteVisits[0].status,
            scheduledAt: row.siteVisits[0].scheduledAt.toISOString(),
          }
        : null,
      counts: row._count,
    })),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
    statusCounts,
    dueSummary: {
      overdue: overdueCount,
      dueToday: dueTodayCount,
      unassigned: unassignedCount,
    },
    canManageAgency,
    isViewerStaff,
    agencyName: agency?.name ?? null,
  };
}

export async function getBrokerLeadDetail(
  actor: AuthorizationActor | null,
  leadId: string
) {
  const access = await requireLeadAccess(actor, leadId);
  const { lead, canEdit, canAssign, agency } = access;
  const isViewerStaff = Boolean(
    lead.organizationId && agency?.id === lead.organizationId && agency.callerMembership.role === "STAFF"
  );

  const [activities, notes, followUps, siteVisits, assignmentHistory, eligibleAgents] =
    await Promise.all([
      prisma.leadActivity.findMany({
        where: { leadId: lead.id },
        orderBy: [{ createdAt: "desc" }],
        take: 60,
        include: { actor: { select: { fullName: true } } },
      }),
      prisma.leadNote.findMany({
        where: { leadId: lead.id },
        orderBy: [{ createdAt: "desc" }],
        take: 40,
        include: { author: { select: { id: true, fullName: true } } },
      }),
      prisma.leadFollowUp.findMany({
        where: { leadId: lead.id },
        orderBy: [{ dueAt: "asc" }],
        take: 30,
        include: { assignedTo: { select: { id: true, fullName: true } } },
      }),
      prisma.siteVisit.findMany({
        where: { leadId: lead.id },
        orderBy: [{ scheduledAt: "desc" }],
        take: 20,
        include: {
          assignedAgent: { select: { id: true, fullName: true } },
          respondedBy: { select: { fullName: true } },
        },
      }),
      prisma.enquiryAssignment.findMany({
        where: { enquiryId: lead.enquiryId },
        orderBy: [{ createdAt: "desc" }],
        take: 20,
        include: {
          assignedTo: { select: { fullName: true } },
          assignedBy: { select: { fullName: true } },
        },
      }),
      canAssign && lead.organizationId
        ? prisma.organizationMembership.findMany({
            where: {
              organizationId: lead.organizationId,
              status: "ACTIVE",
              role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
            },
            include: { user: { select: { id: true, fullName: true } } },
          })
        : Promise.resolve([]),
    ]);

  return {
    id: lead.id,
    enquiryId: lead.enquiryId,
    status: lead.status as LeadStatusValue,
    allowedTransitions: ALLOWED_LEAD_STATUS_TRANSITIONS[lead.status as LeadStatusValue] ?? [],
    priority: lead.priority,
    source: lead.source,
    version: lead.version,
    qualificationNote: lead.qualificationNote,
    budgetNote: lead.budgetNote,
    preferredLocality: lead.preferredLocality,
    timelineNote: lead.timelineNote,
    financingStatus: lead.financingStatus,
    nextFollowUpAt: lead.nextFollowUpAt?.toISOString() ?? null,
    lastActivityAt: lead.lastActivityAt.toISOString(),
    closedAt: lead.closedAt?.toISOString() ?? null,
    closeReason: lead.closeReason,
    createdAt: lead.createdAt.toISOString(),
    canEdit,
    canAssign,
    contact: {
      fullName: lead.enquiry.guestName,
      email: isViewerStaff ? null : lead.enquiry.guestEmail,
      phone: isViewerStaff ? null : lead.enquiry.guestPhone,
      preferredContactMethod: lead.enquiry.preferredContactMethod,
      preferredCallbackTime: lead.enquiry.preferredCallbackTime,
      message: lead.enquiry.message ?? "",
      intent: lead.enquiry.intent,
      whatsappOptIn: lead.enquiry.whatsappOptIn,
      consentAccepted: lead.enquiry.consentAccepted,
      consentVersion: lead.enquiry.consentVersion,
    },
    property: lead.property
      ? {
          id: lead.property.id,
          slug: lead.property.slug,
          referenceCode: lead.property.referenceCode,
          title: lead.property.title,
          price: Number(lead.property.price.toString()),
          priceFrequency: lead.property.priceFrequency,
          status: lead.property.status,
          city: lead.property.location.city,
          locality: lead.property.location.locality,
          coverImageUrl: lead.property.media[0]?.url ?? null,
        }
      : null,
    organization: lead.organization,
    assignedAgent: lead.assignedAgent,
    eligibleAgents: eligibleAgents.map((m) => ({
      userId: m.userId,
      fullName: m.user.fullName,
      role: m.role,
    })),
    activities: activities.map((a) => ({
      id: a.id,
      activityType: a.activityType,
      summary: a.summary,
      actorName: a.actor?.fullName ?? "System",
      createdAt: a.createdAt.toISOString(),
    })),
    notes: notes.map((n) => ({
      id: n.id,
      content: n.content,
      authorId: n.authorId,
      authorName: n.author.fullName,
      canEdit: canEdit && n.authorId === access.user.id,
      editedAt: n.editedAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
    followUps: followUps.map((f) => ({
      id: f.id,
      dueAt: f.dueAt.toISOString(),
      timezone: f.timezone,
      status: f.status,
      note: f.note,
      outcome: f.outcome,
      assignedToName: f.assignedTo.fullName,
      completedAt: f.completedAt?.toISOString() ?? null,
    })),
    siteVisits: siteVisits.map((v) => ({
      id: v.id,
      scheduledAt: v.scheduledAt.toISOString(),
      scheduledEndAt: v.scheduledEndAt?.toISOString() ?? null,
      requestedWindow: v.requestedWindow,
      timezone: v.timezone,
      status: v.status as SiteVisitStatusValue,
      visitorNotes: v.visitorNotes,
      agentNotes: v.agentNotes,
      outcomeNote: v.outcomeNote,
      cancellationReason: v.cancellationReason,
      assignedAgentId: v.assignedAgentId,
      assignedAgentName: v.assignedAgent?.fullName ?? null,
      respondedByName: v.respondedBy?.fullName ?? null,
      respondedAt: v.respondedAt?.toISOString() ?? null,
    })),
    assignmentHistory: assignmentHistory.map((h) => ({
      id: h.id,
      assignedToName: h.assignedTo.fullName,
      assignedByName: h.assignedBy.fullName,
      isActive: h.isActive,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
      unassignedAt: h.unassignedAt?.toISOString() ?? null,
    })),
  };
}

export async function updateLeadStatus(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = leadStatusUpdateSchema.parse(rawInput);

  if (input.expectedVersion !== undefined && lead.version !== input.expectedVersion) {
    throw new PropertyConflictError("Lead was modified in another session. Reload before saving.");
  }

  const current = lead.status as LeadStatusValue;
  if (current === input.status) {
    return { status: lead.status, version: lead.version };
  }

  const allowed = ALLOWED_LEAD_STATUS_TRANSITIONS[current] ?? [];
  if (!allowed.includes(input.status)) {
    throw new PropertyValidationError(
      `Invalid lead status transition from "${current}" to "${input.status}".`
    );
  }

  const now = new Date();
  const isClosed =
    input.status === "CLOSED_WON" ||
    input.status === "CLOSED_LOST" ||
    input.status === "NOT_INTERESTED" ||
    input.status === "SPAM";

  return prisma.$transaction(async (tx) => {
    const updated = await tx.lead.update({
      where: { id: lead.id },
      data: {
        status: input.status,
        lastActivityAt: now,
        closedAt: isClosed ? now : null,
        closeReason: isClosed ? input.reason ?? null : null,
        version: { increment: 1 },
      },
      select: { id: true, status: true, version: true },
    });

    await tx.enquiry.update({
      where: { id: lead.enquiryId },
      data: {
        status: input.status,
        respondedAt: lead.enquiry.respondedAt ?? now,
        buyerStatusSummary: BUYER_SAFE_STATUS_LABELS[input.status].label,
      },
    });

    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: isClosed ? "LEAD_CLOSED" : "STATUS_CHANGED",
        summary: `Lead status moved from ${current.replaceAll("_", " ")} to ${input.status.replaceAll("_", " ")}.${input.reason ? ` Reason: ${input.reason}` : ""}`,
        metadata: { from: current, to: input.status, reason: input.reason ?? null },
        isBuyerVisible: !isClosed || input.status === "CLOSED_WON",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: lead.organizationId,
        action: "crm.lead.status_change",
        entityType: "Lead",
        entityId: lead.id,
        previousState: { status: current },
        nextState: { status: input.status, reason: input.reason ?? null },
      },
    });

    return updated;
  });
}

export async function updateLeadPriority(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = leadPriorityUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.lead.update({
      where: { id: lead.id },
      data: { priority: input.priority, lastActivityAt: new Date(), version: { increment: 1 } },
      select: { id: true, priority: true, version: true },
    });
    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: "PRIORITY_CHANGED",
        summary: `Priority updated from ${lead.priority} to ${input.priority}.`,
        isBuyerVisible: false,
      },
    });

    return updated;
  });
}

export async function updateLeadQualification(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = leadQualificationUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const updated = await tx.lead.update({
      where: { id: lead.id },
      data: {
        qualificationNote: input.qualificationNote ?? null,
        budgetNote: input.budgetNote ?? null,
        preferredLocality: input.preferredLocality ?? null,
        timelineNote: input.timelineNote ?? null,
        financingStatus: input.financingStatus ?? null,
        lastActivityAt: new Date(),
        version: { increment: 1 },
      },
    });
    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: "NOTE_UPDATED",
        summary: "Updated manual lead qualification criteria.",
        isBuyerVisible: false,
      },
    });

    return updated;
  });
}

export async function assignBrokerLead(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, {
    requireWrite: true,
    requireManager: true,
  });
  const input = leadAssignSchema.parse(rawInput);

  if (!lead.organizationId) {
    throw new PropertyValidationError(
      "Team lead assignment requires an agency-managed property lead."
    );
  }

  return prisma.$transaction(
    async (tx) => {
      let targetAgent: { id: string; fullName: string; email: string } | null = null;
      if (input.assignedToUserId) {
        const mem = await tx.organizationMembership.findFirst({
          where: {
            organizationId: lead.organizationId!,
            userId: input.assignedToUserId,
            status: "ACTIVE",
            role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
          },
          include: { user: { select: { id: true, fullName: true, email: true } } },
        });
        if (!mem) {
          throw new PropertyValidationError(
            "Target agent must hold an active non-viewer membership inside the same agency."
          );
        }
        targetAgent = mem.user;
      }

      const now = new Date();
      await tx.enquiryAssignment.updateMany({
        where: { enquiryId: lead.enquiryId, isActive: true },
        data: { isActive: false, unassignedAt: now },
      });

      if (targetAgent) {
        await tx.enquiryAssignment.create({
          data: {
            enquiryId: lead.enquiryId,
            organizationId: lead.organizationId!,
            assignedToUserId: targetAgent.id,
            assignedByUserId: user.id,
            isActive: true,
            note: input.note ?? null,
          },
        });
      }

      const updated = await tx.lead.update({
        where: { id: lead.id },
        data: {
          assignedAgentId: targetAgent?.id ?? null,
          lastActivityAt: now,
          version: { increment: 1 },
        },
        select: { id: true, assignedAgentId: true, version: true },
      });

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          actorId: user.id,
          activityType: !targetAgent
            ? "AGENT_UNASSIGNED"
            : lead.assignedAgentId
              ? "AGENT_REASSIGNED"
              : "AGENT_ASSIGNED",
          summary: targetAgent
            ? `Lead assigned to ${targetAgent.fullName}.${input.note ? ` Note: ${input.note}` : ""}`
            : "Lead unassigned back to agency pool.",
          metadata: { assignedToUserId: targetAgent?.id ?? null },
          isBuyerVisible: false,
        },
      });

      if (targetAgent && targetAgent.id !== user.id) {
        await createUserNotification({
          userId: targetAgent.id,
          type: "ENQUIRY_RECEIVED",
          title: `Lead Assigned: ${lead.enquiry.guestName}`,
          body: `${user.fullName} assigned you the lead for "${lead.property?.title ?? "Property"}".`,
          actionUrl: `/dashboard/broker/leads/${lead.id}`,
          metadata: { leadId: lead.id, enquiryId: lead.enquiryId },
          tx,
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: lead.organizationId,
          action: targetAgent ? "crm.lead.assign" : "crm.lead.unassign",
          entityType: "Lead",
          entityId: lead.id,
          previousState: { assignedAgentId: lead.assignedAgentId },
          nextState: { assignedAgentId: targetAgent?.id ?? null },
        },
      });

      return updated;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function addLeadNote(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = leadNoteCreateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const note = await tx.leadNote.create({
      data: {
        leadId: lead.id,
        authorId: user.id,
        content: input.content,
        isInternal: true,
      },
    });
    await tx.lead.update({
      where: { id: lead.id },
      data: { lastActivityAt: new Date() },
    });
    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: "NOTE_ADDED",
        summary: `Added internal note: "${input.content.slice(0, 120)}${input.content.length > 120 ? "..." : ""}"`,
        isBuyerVisible: false,
      },
    });
    return {
      id: note.id,
      content: note.content,
      authorId: note.authorId,
      authorName: user.fullName,
      createdAt: note.createdAt.toISOString(),
    };
  });
}

export async function editOwnLeadNote(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = leadNoteUpdateSchema.parse(rawInput);

  const existing = await prisma.leadNote.findFirst({
    where: { id: input.noteId, leadId: lead.id },
  });
  if (!existing) throw new PropertyNotFoundError("Lead note not found.");
  if (existing.authorId !== user.id) {
    throw new AuthorizationError("You may only edit notes you authored.", 403, "FORBIDDEN");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.leadNote.update({
      where: { id: existing.id },
      data: { content: input.content, editedAt: new Date() },
    });
    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: "NOTE_UPDATED",
        summary: "Updated an internal lead note.",
        isBuyerVisible: false,
      },
    });

    return updated;
  });
}

export async function scheduleLeadFollowUp(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = followUpCreateSchema.parse(rawInput);

  const dueAt = new Date(input.dueAt);
  if (Number.isNaN(dueAt.getTime())) {
    throw new PropertyValidationError("Provide a valid follow-up date and time.");
  }

  const targetAssigneeId = input.assignedToUserId ?? lead.assignedAgentId ?? user.id;
  if (targetAssigneeId !== user.id && lead.organizationId) {
    const mem = await prisma.organizationMembership.findFirst({
      where: {
        organizationId: lead.organizationId,
        userId: targetAssigneeId,
        status: "ACTIVE",
        role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
      },
    });
    if (!mem) {
      throw new PropertyValidationError("Follow-up assignee must belong to this agency.");
    }
  }

  return prisma.$transaction(async (tx) => {
    const fu = await tx.leadFollowUp.create({
      data: {
        leadId: lead.id,
        assignedToUserId: targetAssigneeId,
        createdByUserId: user.id,
        dueAt,
        timezone: "Asia/Kolkata",
        status: "PENDING",
        note: input.note ?? null,
      },
    });
    await tx.lead.update({
      where: { id: lead.id },
      data: { nextFollowUpAt: dueAt, lastActivityAt: new Date() },
    });
    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: "FOLLOW_UP_SCHEDULED",
        summary: `Scheduled follow-up for ${dueAt.toISOString()}${input.note ? `: ${input.note}` : ""}.`,
        metadata: { followUpId: fu.id, dueAt: dueAt.toISOString() },
        isBuyerVisible: false,
      },
    });
    await scheduleLeadFollowUpReminder({
      followUpId: fu.id,
      leadId: lead.id,
      assignedToUserId: fu.assignedToUserId,
      propertyTitle: lead.property?.title ?? "Property Enquiry",
      leadReference: lead.property?.referenceCode ?? lead.id.slice(0, 8),
      dueAt,
      tx,
    });
    if (tx.auditLog && typeof tx.auditLog.create === "function") {
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: lead.organizationId,
          action: "crm.followup.create",
          entityType: "LeadFollowUp",
          entityId: fu.id,
          nextState: {
            leadId: lead.id,
            assignedToUserId: fu.assignedToUserId,
            dueAt: dueAt.toISOString(),
            status: fu.status,
          },
        },
      });
    }
    return {
      id: fu.id,
      dueAt: fu.dueAt.toISOString(),
      status: fu.status,
      note: fu.note,
    };
  });
}

export async function updateLeadFollowUp(
  actor: AuthorizationActor | null,
  leadId: string,
  followUpId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = followUpUpdateSchema.parse(rawInput);

  const fu = await prisma.leadFollowUp.findFirst({
    where: { id: followUpId, leadId: lead.id },
  });
  if (!fu) throw new PropertyNotFoundError("Follow-up record was not found.");

  const now = new Date();
  let nextDueAt = fu.dueAt;
  if (input.action === "RESCHEDULE") {
    if (!input.dueAt) throw new PropertyValidationError("Provide a new date/time to reschedule.");
    const parsed = new Date(input.dueAt);
    if (Number.isNaN(parsed.getTime())) throw new PropertyValidationError("Invalid follow-up date.");
    nextDueAt = parsed;
  }

  const nextStatus =
    input.action === "COMPLETE"
      ? "COMPLETED"
      : input.action === "CANCEL"
        ? "CANCELLED"
        : "PENDING";

  return prisma.$transaction(async (tx) => {
    const updated = await tx.leadFollowUp.update({
      where: { id: fu.id },
      data: {
        status: nextStatus,
        dueAt: nextDueAt,
        outcome: input.outcome ?? fu.outcome,
        completedAt: nextStatus === "COMPLETED" ? now : null,
        reminderSentAt: input.action === "RESCHEDULE" ? null : fu.reminderSentAt,
      },
    });

    const nextPending = await tx.leadFollowUp.findFirst({
      where: { leadId: lead.id, status: "PENDING" },
      orderBy: [{ dueAt: "asc" }],
      select: { dueAt: true },
    });

    await tx.lead.update({
      where: { id: lead.id },
      data: { nextFollowUpAt: nextPending?.dueAt ?? null, lastActivityAt: now },
    });

    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType:
          input.action === "COMPLETE"
            ? "FOLLOW_UP_COMPLETED"
            : input.action === "CANCEL"
              ? "FOLLOW_UP_CANCELLED"
              : "FOLLOW_UP_RESCHEDULED",
        summary:
          input.action === "COMPLETE"
            ? `Completed follow-up.${input.outcome ? ` Outcome: ${input.outcome}` : ""}`
            : input.action === "CANCEL"
              ? "Cancelled scheduled follow-up."
              : `Rescheduled follow-up to ${nextDueAt.toISOString()}.`,
        isBuyerVisible: false,
      },
    });

    if (input.action === "COMPLETE" || input.action === "CANCEL") {
      await cancelObsoleteScheduledReminders({
        relatedEntityType: "LeadFollowUp",
        relatedEntityId: fu.id,
        reason: `Follow-up marked ${nextStatus}`,
        tx,
      });
    } else if (input.action === "RESCHEDULE") {
      await scheduleLeadFollowUpReminder({
        followUpId: fu.id,
        leadId: lead.id,
        assignedToUserId: updated.assignedToUserId,
        propertyTitle: lead.property?.title ?? "Property Enquiry",
        leadReference: lead.property?.referenceCode ?? lead.id.slice(0, 8),
        dueAt: nextDueAt,
        tx,
      });
    }

    if (tx.auditLog && typeof tx.auditLog.create === "function") {
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: lead.organizationId,
          action: `crm.followup.${input.action.toLowerCase()}`,
          entityType: "LeadFollowUp",
          entityId: fu.id,
          previousState: { status: fu.status, dueAt: fu.dueAt.toISOString() },
          nextState: { status: nextStatus, dueAt: nextDueAt.toISOString() },
        },
      });
    }

    return updated;
  });
}

export async function bulkAssignBrokerLeads(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const agency = await getBrokerAgencyContext(actor);
  const isSuper = Boolean(actor?.roles.includes("SUPER_ADMIN"));

  if (!agency || (!isAgencyManagerRole(agency.callerMembership.role) && !isSuper)) {
    throw new AuthorizationError(
      "Only Agency Owners, Admins, or Managers can bulk-assign leads.",
      403,
      "FORBIDDEN"
    );
  }
  if (agency.status === "SUSPENDED" && !isSuper) {
    throw new AuthorizationError(
      "This agency organization is currently suspended from CRM mutations.",
      403,
      "FORBIDDEN"
    );
  }

  const input = leadBulkAssignSchema.parse(rawInput);
  const uniqueLeadIds = Array.from(new Set(input.leadIds));

  return prisma.$transaction(
    async (tx) => {
      let targetAgent: { id: string; fullName: string } | null = null;
      if (input.assignedToUserId) {
        const mem = await tx.organizationMembership.findFirst({
          where: {
            organizationId: agency.id,
            userId: input.assignedToUserId,
            status: "ACTIVE",
            role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
          },
          include: { user: { select: { id: true, fullName: true } } },
        });
        if (!mem) {
          throw new AuthorizationError(
            "Target agent must hold an active non-viewer membership inside this agency.",
            403,
            "FORBIDDEN"
          );
        }
        targetAgent = mem.user;
      }

      const leads = await tx.lead.findMany({
        where: {
          id: { in: uniqueLeadIds },
          OR: [
            { organizationId: agency.id },
            { property: { organizationId: agency.id, deletedAt: null } },
          ],
        },
        select: { id: true, enquiryId: true, assignedAgentId: true, organizationId: true },
      });

      if (leads.length !== uniqueLeadIds.length) {
        throw new AuthorizationError(
          "One or more selected leads do not belong to your authorized agency scope.",
          403,
          "FORBIDDEN"
        );
      }

      const now = new Date();
      for (const lead of leads) {
        await tx.enquiryAssignment.updateMany({
          where: { enquiryId: lead.enquiryId, isActive: true },
          data: { isActive: false, unassignedAt: now },
        });

        if (targetAgent) {
          await tx.enquiryAssignment.create({
            data: {
              enquiryId: lead.enquiryId,
              organizationId: agency.id,
              assignedToUserId: targetAgent.id,
              assignedByUserId: user.id,
              isActive: true,
              note: input.note ?? null,
            },
          });
        }

        await tx.lead.update({
          where: { id: lead.id },
          data: {
            assignedAgentId: targetAgent?.id ?? null,
            lastActivityAt: now,
            version: { increment: 1 },
          },
        });

        await tx.leadActivity.create({
          data: {
            leadId: lead.id,
            actorId: user.id,
            activityType: !targetAgent
              ? "AGENT_UNASSIGNED"
              : lead.assignedAgentId
                ? "AGENT_REASSIGNED"
                : "AGENT_ASSIGNED",
            summary: targetAgent
              ? `Bulk-assigned lead to ${targetAgent.fullName}.${input.note ? ` Note: ${input.note}` : ""}`
              : "Bulk-unassigned lead back to agency pool.",
            metadata: { assignedToUserId: targetAgent?.id ?? null, bulk: true },
            isBuyerVisible: false,
          },
        });
      }

      if (tx.auditLog && typeof tx.auditLog.create === "function") {
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            organizationId: agency.id,
            action: targetAgent ? "crm.lead.bulk_assign" : "crm.lead.bulk_unassign",
            entityType: "Lead",
            entityId: leads[0]?.id ?? agency.id,
            nextState: {
              count: leads.length,
              leadIds: leads.map((l) => l.id),
              assignedToUserId: targetAgent?.id ?? null,
            },
          },
        });
      }

      return {
        updatedCount: leads.length,
        assignedToUserId: targetAgent?.id ?? null,
        assignedToName: targetAgent?.fullName ?? null,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function createBrokerSiteVisit(
  actor: AuthorizationActor | null,
  leadId: string,
  rawInput: unknown
) {
  const { user, lead } = await requireLeadAccess(actor, leadId, { requireWrite: true });
  const input = brokerSiteVisitCreateSchema.parse(rawInput);

  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new PropertyValidationError("Provide a valid site visit date and time.");
  }

  let scheduledEndAt: Date | null = null;
  if (input.scheduledEndAt) {
    const parsedEnd = new Date(input.scheduledEndAt);
    if (Number.isNaN(parsedEnd.getTime()) || parsedEnd <= scheduledAt) {
      throw new PropertyValidationError("Visit end time must be later than scheduled start time.");
    }
    scheduledEndAt = parsedEnd;
  }

  const targetAgentId = input.assignedAgentId ?? lead.assignedAgentId ?? user.id;
  if (targetAgentId !== user.id && lead.organizationId) {
    const mem = await prisma.organizationMembership.findFirst({
      where: {
        organizationId: lead.organizationId,
        userId: targetAgentId,
        status: "ACTIVE",
        role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
      },
      select: { id: true },
    });
    if (!mem) {
      throw new AuthorizationError(
        "Site visit assignee must hold an active non-viewer membership inside this agency.",
        403,
        "FORBIDDEN"
      );
    }
  }

  const initialStatus: SiteVisitStatusValue = input.buyerConfirmed
    ? "CONFIRMED"
    : "PENDING_CONFIRMATION";
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const created = await tx.siteVisit.create({
      data: {
        propertyId: lead.propertyId ?? null,
        projectId: lead.projectId ?? null,
        enquiryId: lead.enquiryId,
        leadId: lead.id,
        visitorId: lead.enquiry.senderId ?? null,
        assignedAgentId: targetAgentId,
        respondedById: user.id,
        guestName: lead.enquiry.guestName,
        guestEmail: lead.enquiry.guestEmail,
        guestPhone: lead.enquiry.guestPhone,
        scheduledAt,
        scheduledEndAt,
        requestedWindow: input.requestedWindow ?? null,
        timezone: "Asia/Kolkata",
        status: initialStatus,
        agentNotes:
          [input.agentNotes, input.confirmationNote ? `Buyer confirmation: ${input.confirmationNote}` : null]
            .filter(Boolean)
            .join(" | ") || null,
        respondedAt: now,
      },
    });

    await tx.lead.update({
      where: { id: lead.id },
      data: {
        ...(initialStatus === "CONFIRMED" ? { status: "SITE_VISIT_SCHEDULED" } : {}),
        lastActivityAt: now,
      },
    });

    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType:
          initialStatus === "CONFIRMED" ? "SITE_VISIT_CONFIRMED" : "SITE_VISIT_REQUESTED",
        summary: `Broker scheduled site visit (${initialStatus.replaceAll("_", " ")}) for ${scheduledAt.toISOString()}.`,
        metadata: { siteVisitId: created.id, status: initialStatus },
        isBuyerVisible: true,
      },
    });

    if (lead.enquiry.senderId) {
      await createUserNotification({
        userId: lead.enquiry.senderId,
        type: "SITE_VISIT_UPDATE",
        title:
          initialStatus === "CONFIRMED"
            ? "Site Visit Confirmed"
            : "Site Visit Slot Proposed",
        body: `A site visit for "${lead.property?.title ?? "Property"}" was scheduled (${initialStatus.replaceAll("_", " ")}).`,
        actionUrl: "/dashboard/buyer/enquiries",
        metadata: { siteVisitId: created.id, status: initialStatus },
        tx,
      });
    }

    if (initialStatus === "CONFIRMED") {
      await scheduleSiteVisitReminders({
        siteVisitId: created.id,
        visitorUserId: lead.enquiry.senderId ?? null,
        assignedAgentId: targetAgentId,
        propertyTitle: lead.property?.title ?? "Scheduled Property",
        scheduledAt,
        tx,
      });
    }

    if (tx.auditLog && typeof tx.auditLog.create === "function") {
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: lead.organizationId,
          action: "crm.visit.schedule",
          entityType: "SiteVisit",
          entityId: created.id,
          nextState: {
            leadId: lead.id,
            status: initialStatus,
            scheduledAt: scheduledAt.toISOString(),
            assignedAgentId: targetAgentId,
          },
        },
      });
    }

    return {
      id: created.id,
      status: created.status,
      scheduledAt: created.scheduledAt.toISOString(),
      assignedAgentId: created.assignedAgentId,
    };
  });
}

export async function listBrokerFollowUpsWorkspace(actor: AuthorizationActor | null) {
  const { whereScope } = await resolveBrokerScopeWhere(actor);
  if (!isDatabaseConfigured()) {
    return { overdue: [], today: [], upcoming: [], completed: [] };
  }

  const now = new Date();
  const istToday = getIstDayBoundsUtc(now);

  const items = await prisma.leadFollowUp.findMany({
    where: { lead: whereScope },
    orderBy: [{ dueAt: "asc" }],
    take: 80,
    include: {
      assignedTo: { select: { id: true, fullName: true } },
      lead: {
        include: {
          enquiry: { select: { guestName: true } },
          property: { select: { id: true, title: true, referenceCode: true } },
        },
      },
    },
  });

  const mapped = items.map((item) => ({
    id: item.id,
    leadId: item.leadId,
    contactName: item.lead.enquiry.guestName,
    propertyTitle: item.lead.property?.title ?? "Property Enquiry",
    propertyRef: item.lead.property?.referenceCode ?? "",
    assignedToName: item.assignedTo.fullName,
    dueAt: item.dueAt.toISOString(),
    timezone: item.timezone,
    status: item.status,
    note: item.note,
    outcome: item.outcome,
    completedAt: item.completedAt?.toISOString() ?? null,
  }));

  return {
    overdue: mapped.filter((m) => m.status === "PENDING" && new Date(m.dueAt) < now),
    today: mapped.filter(
      (m) =>
        m.status === "PENDING" &&
        new Date(m.dueAt) >= now &&
        new Date(m.dueAt) <= istToday.end
    ),
    upcoming: mapped.filter(
      (m) => m.status === "PENDING" && new Date(m.dueAt) > istToday.end
    ),
    completed: mapped.filter((m) => m.status === "COMPLETED").slice(0, 20),
  };
}

export async function respondToSiteVisit(
  actor: AuthorizationActor | null,
  visitId: string,
  rawInput: unknown
) {
  const visit = await prisma.siteVisit.findUnique({
    where: { id: visitId },
    include: {
      enquiry: { select: { id: true, senderId: true, guestName: true, guestEmail: true, guestPhone: true, whatsappOptIn: true } },
      property: { select: { id: true, slug: true, title: true, referenceCode: true, organizationId: true } },
    },
  });
  if (!visit || !visit.leadId) {
    throw new PropertyNotFoundError("Site visit request was not found.");
  }

  const { user, lead } = await requireLeadAccess(actor, visit.leadId, { requireWrite: true });
  const input = siteVisitRespondSchema.parse(rawInput);
  const settings = await getCrmPlatformSettings();
  const now = new Date();

  const statusMap: Record<typeof input.action, SiteVisitStatusValue> = {
    CONFIRM: "CONFIRMED",
    RESCHEDULE: "RESCHEDULED",
    DECLINE: "DECLINED",
    COMPLETE: "COMPLETED",
    CANCEL: "CANCELLED",
    NO_SHOW: "NO_SHOW",
  };
  const nextStatus = statusMap[input.action];

  let nextScheduledAt = visit.scheduledAt;
  if (input.action === "RESCHEDULE") {
    if (!input.scheduledAt) {
      throw new PropertyValidationError("Provide a valid proposed date/time when rescheduling.");
    }
    const parsed = new Date(input.scheduledAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new PropertyValidationError("Invalid rescheduled date format.");
    }
    nextScheduledAt = parsed;
  }

  if (input.assignedAgentId && lead.organizationId) {
    const mem = await prisma.organizationMembership.findFirst({
      where: {
        organizationId: lead.organizationId,
        userId: input.assignedAgentId,
        status: "ACTIVE",
        role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
      },
    });
    if (!mem) {
      throw new PropertyValidationError("Visit assignee must hold active non-viewer membership.");
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.siteVisit.update({
      where: { id: visit.id },
      data: {
        status: nextStatus,
        scheduledAt: nextScheduledAt,
        scheduledEndAt: input.scheduledEndAt ? new Date(input.scheduledEndAt) : visit.scheduledEndAt,
        agentNotes: input.agentNotes ?? visit.agentNotes,
        outcomeNote: input.outcomeNote ?? visit.outcomeNote,
        cancellationReason: input.cancellationReason ?? visit.cancellationReason,
        assignedAgentId: input.assignedAgentId ?? visit.assignedAgentId ?? user.id,
        respondedById: user.id,
        respondedAt: now,
        ...(nextStatus === "COMPLETED" ? { completedAt: now } : {}),
        ...(nextStatus === "CANCELLED" ? { cancelledAt: now } : {}),
      },
    });

    if (nextStatus === "CONFIRMED" || nextStatus === "COMPLETED") {
      const targetLeadStatus: LeadStatusValue =
        nextStatus === "COMPLETED" ? "SITE_VISIT_COMPLETED" : "SITE_VISIT_SCHEDULED";
      await tx.lead.update({
        where: { id: lead.id },
        data: { status: targetLeadStatus, lastActivityAt: now },
      });
      await tx.enquiry.update({
        where: { id: lead.enquiryId },
        data: {
          status: targetLeadStatus,
          respondedAt: lead.enquiry.respondedAt ?? now,
          buyerStatusSummary: BUYER_SAFE_STATUS_LABELS[targetLeadStatus].label,
        },
      });
    }

    const actType =
      nextStatus === "CONFIRMED"
        ? "SITE_VISIT_CONFIRMED"
        : nextStatus === "RESCHEDULED"
          ? "SITE_VISIT_RESCHEDULED"
          : nextStatus === "COMPLETED"
            ? "SITE_VISIT_COMPLETED"
            : nextStatus === "CANCELLED"
              ? "SITE_VISIT_CANCELLED"
              : nextStatus === "DECLINED"
                ? "SITE_VISIT_DECLINED"
                : "SITE_VISIT_NO_SHOW";

    await tx.leadActivity.create({
      data: {
        leadId: lead.id,
        actorId: user.id,
        activityType: actType,
        summary: `Site visit marked ${nextStatus.replaceAll("_", " ")} (${nextScheduledAt.toISOString()}).${input.agentNotes ? ` Note: ${input.agentNotes}` : ""}`,
        metadata: { siteVisitId: visit.id, status: nextStatus },
        isBuyerVisible: true,
      },
    });

    if (visit.enquiry?.senderId) {
      await createUserNotification({
        userId: visit.enquiry.senderId,
        type: "SITE_VISIT_UPDATE",
        title: `Site Visit ${nextStatus.replaceAll("_", " ")}`,
        body: `Your visit for "${visit.property?.title ?? "Property"}" (${visit.property?.referenceCode ?? ""}) is now ${nextStatus.replaceAll("_", " ")}.`,
        actionUrl: "/dashboard/buyer/enquiries",
        metadata: { siteVisitId: visit.id, status: nextStatus },
        tx,
      });
    }

    const outbox: OutboxEnqueueInput[] = [];
    if (settings.enableEmailNotifications && visit.enquiry?.guestEmail) {
      outbox.push({
        idempotencyKey: `visit-${visit.id}:${nextStatus}:${now.getTime()}`,
        channel: "EMAIL",
        eventType: `SITE_VISIT_${nextStatus}`,
        recipientEmail: visit.enquiry.guestEmail,
        recipientUserId: visit.enquiry.senderId,
        entityType: "SiteVisit",
        entityId: visit.id,
        templateCode: "site_visit_update",
        payload: {
          subject: `Site Visit ${nextStatus.replaceAll("_", " ")} — ${visit.property?.referenceCode ?? "property25"}`,
          heading: `Site Visit Update: ${nextStatus.replaceAll("_", " ")}`,
          body: `Listing: ${visit.property?.title ?? "Property"}\nScheduled (UTC): ${nextScheduledAt.toISOString()} (${visit.timezone})\n${input.agentNotes ? `Advertiser Note: ${input.agentNotes}` : ""}`,
          actionPath: visit.enquiry.senderId
            ? "/dashboard/buyer/enquiries"
            : `/property/${visit.property?.slug ?? ""}`,
          actionLabel: "View Enquiry Status",
        },
      });
    }
    if (
      settings.enableWhatsappNotifications &&
      visit.enquiry?.whatsappOptIn &&
      visit.enquiry.guestPhone
    ) {
      outbox.push({
        idempotencyKey: `visit-wa-${visit.id}:${nextStatus}:${now.getTime()}`,
        channel: "WHATSAPP",
        eventType: `SITE_VISIT_${nextStatus}`,
        recipientPhone: visit.enquiry.guestPhone,
        recipientUserId: visit.enquiry.senderId,
        entityType: "SiteVisit",
        entityId: visit.id,
        templateCode: "bhumisetu_visit_update",
        payload: {
          templateParams: [
            visit.enquiry.guestName,
            visit.property?.title ?? "Property",
            nextStatus.replaceAll("_", " "),
          ],
        },
      });
    }

    await enqueueOutboxEvents(outbox, tx);

    if (nextStatus === "CONFIRMED" || nextStatus === "RESCHEDULED") {
      await scheduleSiteVisitReminders({
        siteVisitId: visit.id,
        visitorUserId: visit.enquiry?.senderId ?? null,
        assignedAgentId: lead.assignedAgentId ?? user.id,
        propertyTitle: visit.property?.title ?? "Scheduled Property",
        scheduledAt: nextScheduledAt,
        tx,
      });
    } else if (
      nextStatus === "CANCELLED" ||
      nextStatus === "DECLINED" ||
      nextStatus === "COMPLETED" ||
      nextStatus === "NO_SHOW"
    ) {
      await cancelObsoleteScheduledReminders({
        relatedEntityType: "SiteVisit",
        relatedEntityId: visit.id,
        reason: `Site visit marked ${nextStatus}`,
        tx,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: lead.organizationId,
        action: `crm.visit.${input.action.toLowerCase()}`,
        entityType: "SiteVisit",
        entityId: visit.id,
        previousState: { status: visit.status },
        nextState: { status: nextStatus, scheduledAt: nextScheduledAt.toISOString() },
      },
    });

    return updated;
  });

  await processNotificationOutboxBatch(4).catch(() => null);
  return {
    id: result.id,
    status: result.status,
    scheduledAt: result.scheduledAt.toISOString(),
  };
}

export async function getBrokerCrmAnalytics(
  actor: AuthorizationActor | null,
  rangeDays = 30
) {
  const { agency, canManageAgency, whereScope } = await resolveBrokerScopeWhere(actor);

  if (!isDatabaseConfigured()) {
    return {
      rangeDays,
      summary: {
        totalLeads: 0,
        newLeads: 0,
        contactedLeads: 0,
        qualifiedLeads: 0,
        interestedLeads: 0,
        visitsRequested: 0,
        visitsConfirmed: 0,
        visitsCompleted: 0,
        closedWon: 0,
        closedLost: 0,
        overdueFollowUps: 0,
        conversionRatePct: 0,
        visitCompletionRatePct: 0,
      },
      byStatus: [] as Array<{ status: string; count: number }>,
      bySource: [] as Array<{ source: string; count: number }>,
      byAgent: [] as Array<{ agentId: string; agentName: string; totalLeads: number; closedWon: number }>,
    };
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - rangeDays * 86_400_000);
  const periodWhere: Prisma.LeadWhereInput = { AND: [whereScope, { createdAt: { gte: cutoff } }] };

  const [leads, overdueFollowUps, visits] = await Promise.all([
    prisma.lead.findMany({
      where: periodWhere,
      orderBy: { createdAt: "desc" },
      take: 2000,
      select: {
        id: true,
        status: true,
        source: true,
        assignedAgentId: true,
        assignedAgent: { select: { id: true, fullName: true } },
      },
    }),
    prisma.leadFollowUp.count({
      where: { lead: whereScope, status: "PENDING", dueAt: { lt: now } },
    }),
    prisma.siteVisit.findMany({
      where: { lead: periodWhere },
      orderBy: { createdAt: "desc" },
      take: 2000,
      select: { id: true, status: true },
    }),
  ]);

  const byStatusMap = new Map<string, number>();
  const bySourceMap = new Map<string, number>();
  const byAgentMap = new Map<string, { agentId: string; agentName: string; totalLeads: number; closedWon: number }>();

  for (const lead of leads) {
    byStatusMap.set(lead.status, (byStatusMap.get(lead.status) ?? 0) + 1);
    const src = lead.source.split(":")[0] || lead.source;
    bySourceMap.set(src, (bySourceMap.get(src) ?? 0) + 1);

    if (canManageAgency && lead.assignedAgentId && lead.assignedAgent) {
      const curr = byAgentMap.get(lead.assignedAgentId) ?? {
        agentId: lead.assignedAgentId,
        agentName: lead.assignedAgent.fullName,
        totalLeads: 0,
        closedWon: 0,
      };
      curr.totalLeads += 1;
      if (lead.status === "CLOSED_WON") curr.closedWon += 1;
      byAgentMap.set(lead.assignedAgentId, curr);
    }
  }

  const totalLeads = leads.length;
  const closedWon = byStatusMap.get("CLOSED_WON") ?? 0;
  const closedLost =
    (byStatusMap.get("CLOSED_LOST") ?? 0) + (byStatusMap.get("NOT_INTERESTED") ?? 0);
  const visitsRequested = visits.length;
  const visitsConfirmed = visits.filter(
    (v) => v.status === "CONFIRMED" || v.status === "RESCHEDULED"
  ).length;
  const visitsCompleted = visits.filter((v) => v.status === "COMPLETED").length;

  return {
    rangeDays,
    agencyName: agency?.name ?? null,
    summary: {
      totalLeads,
      newLeads: byStatusMap.get("NEW") ?? 0,
      contactedLeads: byStatusMap.get("CONTACTED") ?? 0,
      qualifiedLeads: byStatusMap.get("QUALIFIED") ?? 0,
      interestedLeads: byStatusMap.get("INTERESTED") ?? 0,
      visitsRequested,
      visitsConfirmed,
      visitsCompleted,
      closedWon,
      closedLost,
      overdueFollowUps,
      conversionRatePct: totalLeads > 0 ? Math.round((closedWon / totalLeads) * 1000) / 10 : 0,
      visitCompletionRatePct:
        visitsRequested > 0 ? Math.round((visitsCompleted / visitsRequested) * 1000) / 10 : 0,
    },
    byStatus: Array.from(byStatusMap.entries()).map(([status, count]) => ({ status, count })),
    bySource: Array.from(bySourceMap.entries()).map(([source, count]) => ({ source, count })),
    byAgent: Array.from(byAgentMap.values()).sort((a, b) => b.totalLeads - a.totalLeads),
  };
}

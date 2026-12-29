import {approveDefaultBrokerAccess} from "@/modules/auth/broker-access";
import { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { normalizePhoneNumber } from "@/validations/auth";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  getBrokerAgencyContext,
  isAgencyManagerRole,
  requireVerifiedBrokerOrOnboardingUser,
} from "@/modules/agency/service";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";
import { listUserNotifications } from "@/modules/notifications/service";
import {
  getUtcDateOnly,
  type DailyAnalyticsPoint,
} from "@/modules/properties/analytics-service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
} from "@/modules/properties/errors";
import {
  getPropertyPostingSettings,
  listManagedProperties,
  type ManagedPropertyRowDto,
} from "@/modules/properties/posting-service";
import {
  brokerProfileUpdateSchema,
  brokerSettingsUpdateSchema,
  enquiryAssignmentMutationSchema,
  type BrokerDashboardConfigPayload,
} from "@/validations/broker-dashboard";
import {
  ownerAnalyticsQuerySchema,
  ownerEnquiryListQuerySchema,
  type PublicContactPreferenceValue,
} from "@/validations/owner-dashboard";
import type { ListingStatusValue } from "@/validations/property";

async function buildBrokerPropertyScopeWhere(
  actor: AuthorizationActor & { userId: string },
  agencyContextId?: string | null,
  callerAgencyRole?: string | null
): Promise<Prisma.PropertyWhereInput> {
  const canManageAgency = Boolean(
    agencyContextId && isAgencyManagerRole(callerAgencyRole)
  );
  const canReadAgencyStaff = Boolean(
    agencyContextId && callerAgencyRole === "STAFF"
  );

  const manageableOrgIds = actor.organizations
    .filter(
      (org) =>
        org.isActive &&
        hasPermission(actor, "property:manage_org_inventory", org.organizationId)
    )
    .map((org) => org.organizationId);

  if (canManageAgency && agencyContextId && !manageableOrgIds.includes(agencyContextId)) {
    manageableOrgIds.push(agencyContextId);
  }
  if (canReadAgencyStaff && agencyContextId) {
    return {
      deletedAt: null,
      OR: [
        { ownerId: actor.userId },
        { listedById: actor.userId },
        { organizationId: agencyContextId },
      ],
    };
  }

  return {
    deletedAt: null,
    OR: [
      { ownerId: actor.userId },
      { listedById: actor.userId },
      ...(manageableOrgIds.length > 0
        ? [{ organizationId: { in: manageableOrgIds } }]
        : []),
      {
        assignments: {
          some: {
            assignedToUserId: actor.userId,
            isActive: true,
            organization: {
              deletedAt: null,
              status: { not: "SUSPENDED" },
              memberships: { some: { userId: actor.userId, status: "ACTIVE" } },
            },
          },
        },
      },
    ],
  };
}

export interface BrokerLeadItemDto {
  id: string;
  /** CRM lead record behind this enquiry; the lead page is addressed by this id, not by the enquiry id. */
  leadId?: string | null;
  propertyId: string | null;
  propertyTitle: string | null;
  propertySlug: string | null;
  propertyReferenceCode: string | null;
  organizationId: string | null;
  senderDisplayName: string;
  senderContactSummary: string | null;
  message: string;
  intent: string;
  status: string;
  source: string;
  assignedToUserId: string | null;
  assignedToName: string | null;
  createdAt: string;
}

export async function getBrokerAnalyticsOverview(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
): Promise<{
  rangeDays: number;
  totals: {
    activeListings: number;
    viewsTotal: number;
    uniqueViewsTotal: number;
    periodViews: number;
    periodUniqueViews: number;
    enquiryCount: number;
    favoriteCount: number;
  };
  series: DailyAnalyticsPoint[];
  topProperties: Array<{
    id: string;
    slug: string;
    title: string;
    referenceCode: string;
    status: string;
    viewsTotal: number;
    uniqueViewsTotal: number;
    enquiryCount: number;
    favoriteCount: number;
    assignedToName: string | null;
  }>;
  byAgentSummary: Array<{
    userId: string;
    fullName: string;
    assignedCount: number;
    viewsTotal: number;
  }>;
}> {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const query = ownerAnalyticsQuerySchema.parse(rawQuery ?? {});

  const authed = actor as AuthorizationActor & { userId: string };
  const agency = await getBrokerAgencyContext(actor);
  const scopeWhere = await buildBrokerPropertyScopeWhere(
    authed,
    agency?.id,
    agency?.callerMembership.role
  );

  const properties = await prisma.property.findMany({
    where: scopeWhere,
    orderBy: [{ viewsTotal: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      referenceCode: true,
      status: true,
      viewsTotal: true,
      uniqueViewsTotal: true,
      assignments: {
        where: { isActive: true },
        take: 1,
        select: {
          assignedToUserId: true,
          assignedTo: { select: { fullName: true } },
        },
      },
      _count: {
        select: { enquiries: true, savedBy: true },
      },
    },
  });

  const propIds = properties.map((p) => p.id);
  const startDate = new Date(getUtcDateOnly().getTime() - (query.rangeDays - 1) * 86400000);
  const dailyRows = propIds.length
    ? await prisma.propertyAnalyticsDaily.findMany({
        where: { propertyId: { in: propIds }, date: { gte: startDate } },
        orderBy: { date: "asc" },
        select: { date: true, viewsCount: true, uniqueViewsCount: true },
      })
    : [];

  const byDate = new Map<string, { viewsCount: number; uniqueViewsCount: number }>();
  for (const row of dailyRows) {
    const key = row.date.toISOString().slice(0, 10);
    const curr = byDate.get(key) ?? { viewsCount: 0, uniqueViewsCount: 0 };
    byDate.set(key, {
      viewsCount: curr.viewsCount + row.viewsCount,
      uniqueViewsCount: curr.uniqueViewsCount + row.uniqueViewsCount,
    });
  }

  const today = getUtcDateOnly();
  const series: DailyAnalyticsPoint[] = [];
  for (let i = query.rangeDays - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const stats = byDate.get(key) ?? { viewsCount: 0, uniqueViewsCount: 0 };
    series.push({ date: key, ...stats });
  }

  const agentStats = new Map<string, { userId: string; fullName: string; assignedCount: number; viewsTotal: number }>();
  if (agency && isAgencyManagerRole(agency.callerMembership.role)) {
    for (const p of properties) {
      const a = p.assignments[0];
      if (!a) continue;
      const existing = agentStats.get(a.assignedToUserId) ?? {
        userId: a.assignedToUserId,
        fullName: a.assignedTo.fullName,
        assignedCount: 0,
        viewsTotal: 0,
      };
      existing.assignedCount += 1;
      existing.viewsTotal += p.viewsTotal;
      agentStats.set(a.assignedToUserId, existing);
    }
  } else {
    void user;
  }

  return {
    rangeDays: query.rangeDays,
    totals: {
      activeListings: properties.filter((p) => p.status === "ACTIVE").length,
      viewsTotal: properties.reduce((s, p) => s + p.viewsTotal, 0),
      uniqueViewsTotal: properties.reduce((s, p) => s + p.uniqueViewsTotal, 0),
      periodViews: series.reduce((s, item) => s + item.viewsCount, 0),
      periodUniqueViews: series.reduce((s, item) => s + item.uniqueViewsCount, 0),
      enquiryCount: properties.reduce((s, p) => s + p._count.enquiries, 0),
      favoriteCount: properties.reduce((s, p) => s + p._count.savedBy, 0),
    },
    series,
    topProperties: properties.slice(0, 6).map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      referenceCode: p.referenceCode,
      status: p.status,
      viewsTotal: p.viewsTotal,
      uniqueViewsTotal: p.uniqueViewsTotal,
      enquiryCount: p._count.enquiries,
      favoriteCount: p._count.savedBy,
      assignedToName: p.assignments[0]?.assignedTo.fullName ?? null,
    })),
    byAgentSummary: Array.from(agentStats.values()).sort((a, b) => b.viewsTotal - a.viewsTotal),
  };
}

export async function listBrokerLeads(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
): Promise<{
  items: BrokerLeadItemDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  canAssignLeads: boolean;
}> {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const query = ownerEnquiryListQuerySchema.parse(rawQuery ?? {});

  const authed = actor as AuthorizationActor & { userId: string };
  const agency = await getBrokerAgencyContext(actor);
  const canManageAgencyLeads = Boolean(
    agency && isAgencyManagerRole(agency.callerMembership.role) && agency.status !== "SUSPENDED"
  );

  const isViewerStaff = agency?.callerMembership.role === "STAFF";

  const scopeOr: Prisma.EnquiryWhereInput[] = [
    { recipientUserId: user.id },
    { property: { OR: [{ ownerId: user.id }, { listedById: user.id }], deletedAt: null } },
    {
      assignments: {
        some: { assignedToUserId: user.id, isActive: true },
      },
    },
  ];
  if (canManageAgencyLeads && agency) {
    scopeOr.push({ organizationId: agency.id });
    scopeOr.push({ property: { organizationId: agency.id, deletedAt: null } });
  }

  const where: Prisma.EnquiryWhereInput = {
    OR: scopeOr,
    ...(query.propertyId ? { propertyId: query.propertyId } : {}),
    ...(query.status !== "ALL" ? { status: query.status } : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalCount] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
      include: {
        property: { select: { id: true, title: true, slug: true, referenceCode: true } },
        sender: { select: { fullName: true, email: true, phone: true } },
        lead: { select: { id: true } },
        assignments: {
          where: { isActive: true },
          take: 1,
          select: {
            assignedToUserId: true,
            assignedTo: { select: { fullName: true } },
          },
        },
      },
    }),
    prisma.enquiry.count({ where }),
  ]);

  void authed;

  return {
    items: rows.map((row) => ({
      id: row.id,
      leadId: row.lead?.id ?? null,
      propertyId: row.property?.id ?? row.propertyId ?? null,
      propertyTitle: row.property?.title ?? null,
      propertySlug: row.property?.slug ?? null,
      propertyReferenceCode: row.property?.referenceCode ?? null,
      organizationId: row.organizationId ?? null,
      senderDisplayName:
        row.sender?.fullName ?? row.guestName ?? "Home Seeker",
      // Read-only agency viewers never receive buyer contact details, here or in the CRM list.
      senderContactSummary: isViewerStaff ? null :
        row.guestPhone ?? row.sender?.phone ?? row.guestEmail ?? row.sender?.email ?? null,
      message: row.message ?? "",
      intent: row.intent,
      status: row.status,
      source: row.source,
      assignedToUserId: row.assignments[0]?.assignedToUserId ?? null,
      assignedToName: row.assignments[0]?.assignedTo.fullName ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
    canAssignLeads: canManageAgencyLeads,
  };
}

export async function assignBrokerEnquiry(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const agency = await getBrokerAgencyContext(actor);
  if (!agency || !isAgencyManagerRole(agency.callerMembership.role)) {
    throw new AuthorizationError(
      "Only Agency Owners or Managers can assign leads across agents.",
      403,
      "FORBIDDEN"
    );
  }
  if (agency.status === "SUSPENDED") {
    throw new AuthorizationError("Suspended agencies cannot reassign leads.", 403, "FORBIDDEN");
  }

  const input = enquiryAssignmentMutationSchema.parse(rawInput);

  return prisma.$transaction(
    async (tx) => {
      const enquiry = await tx.enquiry.findFirst({
        where: {
          id: input.enquiryId,
          OR: [
            { organizationId: agency.id },
            { property: { organizationId: agency.id } },
          ],
        },
        select: { id: true },
      });
      if (!enquiry) {
        throw new PropertyNotFoundError("Enquiry was not found inside this agency's scope.");
      }

      if (input.assignedToUserId) {
        const member = await tx.organizationMembership.findFirst({
          where: {
            organizationId: agency.id,
            userId: input.assignedToUserId,
            status: "ACTIVE",
          },
          select: { id: true },
        });
        if (!member) {
          throw new AuthorizationError(
            "Target agent does not belong to this agency.",
            403,
            "FORBIDDEN"
          );
        }
      }

      await tx.enquiryAssignment.updateMany({
        where: { enquiryId: enquiry.id, isActive: true },
        data: { isActive: false, unassignedAt: new Date() },
      });

      if (input.assignedToUserId) {
        await tx.enquiryAssignment.create({
          data: {
            enquiryId: enquiry.id,
            organizationId: agency.id,
            assignedToUserId: input.assignedToUserId,
            assignedByUserId: actor!.userId!,
            isActive: true,
            note: input.note ?? null,
          },
        });
      }

      if (tx.lead && typeof tx.lead.updateMany === "function") {
        await tx.lead.updateMany({
          where: { enquiryId: enquiry.id },
          data: {
            assignedAgentId: input.assignedToUserId ?? null,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: actor!.userId!,
          organizationId: agency.id,
          action: input.assignedToUserId ? "agency.enquiry.assign" : "agency.enquiry.unassign",
          entityType: "Enquiry",
          entityId: enquiry.id,
          nextState: { assignedToUserId: input.assignedToUserId },
        },
      });

      return { enquiryId: enquiry.id, assignedToUserId: input.assignedToUserId };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function getBrokerDashboardOverview(
  actor: AuthorizationActor | null
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const authed = actor as AuthorizationActor & { userId: string };
  const agency = await getBrokerAgencyContext(actor);

  const [
    managedAll,
    assignedPage,
    leadsPage,
    analytics,
    notificationsPage,
    verification,
    brokerProfile,
    postingSettings,
    cms,
    recentAgencyLogs,
    openFollowUpsCount,
    scheduledSiteVisitsCount,
    activePipelineLeadsCount,
  ] = await Promise.all([
    listManagedProperties(authed, { page: 1, pageSize: 6, scope: "all" }),
    listManagedProperties(authed, { page: 1, pageSize: 5, scope: "assigned" }),
    listBrokerLeads(authed, { page: 1, pageSize: 5 }),
    getBrokerAnalyticsOverview(authed, { rangeDays: 30 }),
    listUserNotifications(authed, { page: 1, pageSize: 5 }),
    prisma.businessVerification.findUnique({
      where: { userId_type: { userId: user.id, type: "BROKER" } },
      select: { status: true, submittedAt: true, reviewedAt: true, decisionReason: true },
    }),
    prisma.brokerProfile.findUnique({
      where: { userId: user.id },
      select: {
        agencyName: true,
        businessEmail: true,
        businessPhone: true,
        city: true,
        reraRegistrationNo: true,
        displayName: true,
        publicIdentifier: true,
        showPublicProfile: true,
      },
    }),
    getPropertyPostingSettings(),
    getPublishedBrokerDashboardCmsConfig(),
    agency && isAgencyManagerRole(agency.callerMembership.role)
      ? prisma.auditLog.findMany({
          where: { organizationId: agency.id },
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { actor: { select: { fullName: true } } },
        })
      : Promise.resolve([]),
    typeof prisma.leadFollowUp?.count === "function"
      ? prisma.leadFollowUp.count({
          where: {
            status: "PENDING",
            ...(agency && isAgencyManagerRole(agency.callerMembership.role)
              ? {
                  lead: {
                    OR: [
                      { organizationId: agency.id },
                      { assignedAgentId: user.id },
                      { advertiserUserId: user.id },
                    ],
                  },
                }
              : { assignedToUserId: user.id }),
          },
        })
      : Promise.resolve(0),
    typeof prisma.siteVisit?.count === "function"
      ? prisma.siteVisit.count({
          where: {
            status: { in: ["REQUESTED", "PENDING_CONFIRMATION", "CONFIRMED", "RESCHEDULED"] },
            ...(agency && isAgencyManagerRole(agency.callerMembership.role)
              ? {
                  OR: [
                    { assignedAgentId: user.id },
                    { property: { organizationId: agency.id, deletedAt: null } },
                  ],
                }
              : { assignedAgentId: user.id }),
          },
        })
      : Promise.resolve(0),
    typeof prisma.lead?.count === "function"
      ? prisma.lead.count({
          where: {
            status: { notIn: ["CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED", "SPAM"] },
            OR: [
              { advertiserUserId: user.id },
              { assignedAgentId: user.id },
              ...(agency && isAgencyManagerRole(agency.callerMembership.role)
                ? [{ organizationId: agency.id }]
                : []),
            ],
          },
        })
      : Promise.resolve(0),
  ]);

  const sc = managedAll.statusCounts;
  const totalListings = Object.values(sc).reduce((sum, n) => sum + n, 0);

  return {
    mode: agency ? ("AGENCY" as const) : ("INDEPENDENT" as const),
    statusCounts: sc,
    summary: {
      totalListings,
      publishedListings: sc.ACTIVE ?? 0,
      pendingApprovalListings: sc.PENDING_MODERATION ?? 0,
      draftListings: sc.DRAFT ?? 0,
      rejectedListings: sc.REJECTED ?? 0,
      changesRequestedListings: sc.CHANGES_REQUESTED ?? 0,
      assignedListings: assignedPage.totalCount,
      totalViews: analytics.totals.viewsTotal,
      totalEnquiries: leadsPage.totalCount,
      totalFavorites: analytics.totals.favoriteCount,
      unreadNotifications: notificationsPage.unreadCount,
      openFollowUps: openFollowUpsCount,
      scheduledSiteVisits: scheduledSiteVisitsCount,
      activePipelineLeads: activePipelineLeadsCount,
    },
    broker: {
      id: user.id,
      fullName: user.fullName,
      displayName: brokerProfile?.displayName ?? user.fullName,
      email: user.email,
      city: brokerProfile?.city ?? null,
      reraRegistrationNo: brokerProfile?.reraRegistrationNo ?? null,
      verificationStatus: verification?.status ?? "NOT_SUBMITTED",
      verificationReason: verification?.decisionReason ?? null,
      hasVerifiedBrokerRole: actor!.roles.includes("BROKER") || actor!.roles.includes("SUPER_ADMIN"),
    },
    agency,
    recentProperties: managedAll.items as ManagedPropertyRowDto[],
    assignedProperties: assignedPage.items as ManagedPropertyRowDto[],
    pendingTasks: managedAll.items
      .filter((p) => p.status === "DRAFT" || p.status === "CHANGES_REQUESTED" || p.status === "PENDING_MODERATION" || p.hasPendingRevision)
      .slice(0, 5),
    recentLeads: leadsPage.items,
    recentNotifications: notificationsPage.items,
    analytics,
    agencyActivity: recentAgencyLogs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      actorName: log.actor?.fullName ?? "System",
      createdAt: log.createdAt.toISOString(),
    })),
    showBrokerAnalytics: postingSettings.showBrokerAnalytics ?? true,
    cmsConfig: cms.config as BrokerDashboardConfigPayload,
    cmsFaqs: cms.faqs,
  };
}

/** Listings whose paid visibility period has ended or ends within `withinDays`, latest end date first. */
export async function listBrokerExpiringListings(
  actor: AuthorizationActor | null,
  withinDays = 7
) {
  await requireVerifiedBrokerOrOnboardingUser(actor);
  if (!isDatabaseConfigured()) return [];
  const agency = await getBrokerAgencyContext(actor);
  const scopeWhere = await buildBrokerPropertyScopeWhere(
    actor as AuthorizationActor & { userId: string },
    agency?.id,
    agency?.callerMembership.role
  );
  const rows = await prisma.property.findMany({
    where: {
      AND: [
        scopeWhere,
        { status: { in: ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED"] } },
        { expiresAt: { lte: new Date(Date.now() + withinDays * 86_400_000) } },
      ],
    },
    orderBy: { expiresAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      referenceCode: true,
      status: true,
      expiresAt: true,
      location: { select: { city: true, locality: true } },
      media: {
        where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { url: true },
      },
    },
  });
  return rows
    .filter((row) => row.expiresAt)
    .map((row) => ({
      id: row.id,
      title: row.title,
      referenceCode: row.referenceCode,
      status: row.status as string,
      expiresAt: row.expiresAt!.toISOString(),
      city: row.location?.city ?? "",
      locality: row.location?.locality ?? "",
      coverImageUrl: row.media[0]?.url ?? null,
    }));
}

export type BrokerExpiringListing = Awaited<ReturnType<typeof listBrokerExpiringListings>>[number];

export async function getBrokerPropertyDetail(
  actor: AuthorizationActor | null,
  propertyId: string
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const agency = await getBrokerAgencyContext(actor);

  const row = await prisma.property.findFirst({
    where: { id: propertyId, deletedAt: null },
    include: {
      location: { select: { city: true, locality: true, state: true } },
      categoryDefinition: { select: { name: true } },
      propertyTypeDefinition: { select: { name: true } },
      owner: { select: { id: true, fullName: true } },
      listedBy: { select: { id: true, fullName: true } },
      organization: { select: { id: true, name: true, status: true } },
      assignments: {
        orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
        take: 15,
        include: {
          assignedTo: { select: { id: true, fullName: true, email: true } },
          assignedBy: { select: { fullName: true } },
        },
      },
      media: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          url: true,
          altText: true,
          mediaType: true,
          isPrimary: true,
          moderationStatus: true,
        },
      },
      moderationHistory: {
        orderBy: [{ createdAt: "desc" }],
        take: 20,
        select: {
          id: true,
          action: true,
          fromStatus: true,
          toStatus: true,
          reason: true,
          createdAt: true,
        },
      },
      _count: { select: { enquiries: true, savedBy: true } },
    },
  });

  if (!row) {
    throw new PropertyNotFoundError("Property listing was not found.");
  }

  const isOwnerOrLister = row.ownerId === user.id || row.listedById === user.id;
  const isOrgMember = Boolean(row.organizationId && agency?.id === row.organizationId);
  const canManageAgency = Boolean(
    isOrgMember && isAgencyManagerRole(agency?.callerMembership.role)
  );
  const isViewerStaff = Boolean(isOrgMember && agency?.callerMembership.role === "STAFF");
  // Enforce agency boundary: if a property belongs to an organization, assigned agents must hold active membership in that same organization.
  const isAssignedToCaller =
    (!row.organizationId || isOrgMember) &&
    row.assignments.some((a) => a.isActive && a.assignedToUserId === user.id);
  const isSuper = actor!.roles.includes("SUPER_ADMIN");

  if (!isOwnerOrLister && !canManageAgency && !isViewerStaff && !isAssignedToCaller && !isSuper) {
    throw new AuthorizationError(
      "You do not have permission to view this brokerage property.",
      403,
      "FORBIDDEN"
    );
  }

  const canMutate =
    !isViewerStaff &&
    agency?.status !== "SUSPENDED" &&
    (isOwnerOrLister || canManageAgency || isAssignedToCaller || isSuper);

  const activeAssignment = row.assignments.find((a) => a.isActive) ?? null;

  return {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode,
    title: row.title,
    description: row.description,
    status: row.status as ListingStatusValue,
    version: row.version,
    purposeCode: row.listingPurposeCode ?? row.transactionType,
    categoryName: row.categoryDefinition?.name ?? row.category,
    propertyTypeName: row.propertyTypeDefinition?.name ?? row.propertyType,
    city: row.location.city,
    locality: row.location.locality,
    state: row.location.state,
    price: Number(row.price.toString()),
    priceFrequency: row.priceFrequency,
    bedrooms: row.bedrooms,
    carpetAreaSqft: row.carpetAreaSqft ? Number(row.carpetAreaSqft.toString()) : null,
    isVerified: row.isVerified,
    moderationReason: row.moderationReason,
    // Phase 21 Privacy: Do not expose private legal owner identity to non-owner assigned agents or read-only staff.
    legalOwnerName:
      isOwnerOrLister || canManageAgency || isSuper
        ? row.owner.fullName
        : "Property Owner (Private)",
    listedByName: row.listedBy.fullName,
    organization: row.organization
      ? {
          id: row.organization.id,
          name: row.organization.name,
          status: row.organization.status,
        }
      : null,
    canEdit: canMutate,
    canReassign: Boolean(
      row.organizationId &&
        agency?.id === row.organizationId &&
        isAgencyManagerRole(agency?.callerMembership.role) &&
        agency.status !== "SUSPENDED"
    ),
    activeAssignment: activeAssignment
      ? {
          id: activeAssignment.id,
          assignedToUserId: activeAssignment.assignedToUserId,
          assignedToName: activeAssignment.assignedTo.fullName,
          assignedToEmail: activeAssignment.assignedTo.email,
          note: activeAssignment.note,
          assignedAt: activeAssignment.createdAt.toISOString(),
        }
      : null,
    assignmentHistory: row.assignments.map((a) => ({
      id: a.id,
      assignedToName: a.assignedTo.fullName,
      assignedByName: a.assignedBy.fullName,
      isActive: a.isActive,
      note: a.note,
      createdAt: a.createdAt.toISOString(),
      unassignedAt: a.unassignedAt?.toISOString() ?? null,
    })),
    analytics: {
      viewsTotal: row.viewsTotal,
      uniqueViewsTotal: row.uniqueViewsTotal,
      enquiryCount: row._count.enquiries,
      favoriteCount: row._count.savedBy,
    },
    media: row.media,
    moderationHistory: row.moderationHistory.map((h) => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
    })),
  };
}

export async function getBrokerProfileAndSettings(actor: AuthorizationActor | null) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const fullUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      emailVerifiedAt: true,
      status: true,
      roles: true,
      brokerProfile: true,
      notificationPreferences: true,
      businessVerification: {
        where: { type: "BROKER" },
        select: { status: true, submittedAt: true, reviewedAt: true, decisionReason: true },
      },
    },
  });

  if (!fullUser) {
    throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "Account not available.", 404);
  }

  return {
    id: fullUser.id,
    fullName: fullUser.fullName,
    email: fullUser.email,
    phone: fullUser.phone,
    emailVerifiedAt: fullUser.emailVerifiedAt?.toISOString() ?? null,
    status: fullUser.status,
    roles: fullUser.roles,
    displayName: fullUser.brokerProfile?.displayName ?? fullUser.fullName,
    agencyName: fullUser.brokerProfile?.agencyName ?? null,
    businessEmail: fullUser.brokerProfile?.businessEmail ?? null,
    businessPhone: fullUser.brokerProfile?.businessPhone ?? null,
    city: fullUser.brokerProfile?.city ?? null,
    reraRegistrationNo: fullUser.brokerProfile?.reraRegistrationNo ?? null,
    bio: fullUser.brokerProfile?.bio ?? null,
    operatingAreas: fullUser.brokerProfile?.operatingAreas ?? [],
    publicIdentifier: fullUser.brokerProfile?.publicIdentifier ?? null,
    publicContactPreference:
      (fullUser.brokerProfile?.publicContactPreference as PublicContactPreferenceValue | undefined) ??
      "ENQUIRY_AND_PHONE",
    showPublicProfile: fullUser.brokerProfile?.showPublicProfile ?? false,
    verification: fullUser.businessVerification[0] ?? null,
    notificationPreferences: fullUser.notificationPreferences ?? {
      emailEnquiries: true,
      emailSavedSearches: true,
      productUpdates: false,
      securityAlerts: true,
    },
  };
}

export async function updateBrokerPublicAndAccountProfile(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const input = brokerProfileUpdateSchema.parse(rawInput);
  const normalizedPhone = input.businessPhone
    ? normalizePhoneNumber(input.businessPhone)
    : null;

  try {
    return await prisma.$transaction(async (tx) => {
      const prev = await tx.brokerProfile.findUnique({ where: { userId: user.id } });
      const complianceChanged = Boolean(
        prev &&
          (prev.agencyName !== (input.agencyName ?? null) ||
            prev.businessEmail !== (input.businessEmail ?? null) ||
            prev.businessPhone !== normalizedPhone ||
            prev.city !== (input.city ?? null) ||
            prev.reraRegistrationNo !== (input.reraRegistrationNo ?? null))
      );

      await tx.user.update({
        where: { id: user.id },
        data: { fullName: input.fullName },
      });

      await tx.brokerProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          displayName: input.displayName ?? input.fullName,
          agencyName: input.agencyName ?? null,
          businessEmail: input.businessEmail ?? null,
          businessPhone: normalizedPhone,
          city: input.city ?? null,
          reraRegistrationNo: input.reraRegistrationNo ?? null,
          bio: input.bio ?? null,
          operatingAreas: input.operatingAreas,
          publicIdentifier: input.publicIdentifier ?? null,
          publicContactPreference: input.publicContactPreference,
          showPublicProfile: input.showPublicProfile,
        },
        update: {
          displayName: input.displayName ?? input.fullName,
          agencyName: input.agencyName ?? null,
          businessEmail: input.businessEmail ?? null,
          businessPhone: normalizedPhone,
          city: input.city ?? null,
          reraRegistrationNo: input.reraRegistrationNo ?? null,
          bio: input.bio ?? null,
          operatingAreas: input.operatingAreas,
          publicIdentifier: input.publicIdentifier ?? null,
          publicContactPreference: input.publicContactPreference,
          showPublicProfile: input.showPublicProfile,
        },
      });

      if(complianceChanged){
        await tx.brokerProfile.update({where:{userId:user.id},data:{verifiedAt:null}});
        await approveDefaultBrokerAccess(tx,user.id,"broker_profile_update");
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "broker.profile.update",
          entityType: "BrokerProfile",
          entityId: user.id,
          nextState: {
            publicIdentifier: input.publicIdentifier ?? null,
            showPublicProfile: input.showPublicProfile,
            businessDetailsChanged:complianceChanged,complianceReReviewTriggered: false,
          },
        },
      });

      return { updated: true, businessDetailsChanged:complianceChanged,complianceReReviewTriggered: false };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PropertyConflictError("That public handle is already registered by another broker.");
    }
    throw error;
  }
}

export async function updateBrokerSettings(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  const input = brokerSettingsUpdateSchema.parse(rawInput);

  await prisma.$transaction(async (tx) => {
    await tx.userNotificationPreference.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        emailEnquiries: input.emailEnquiries,
        emailSavedSearches: input.emailSavedSearches,
        productUpdates: input.productUpdates,
        securityAlerts: input.securityAlerts,
      },
      update: {
        emailEnquiries: input.emailEnquiries,
        emailSavedSearches: input.emailSavedSearches,
        productUpdates: input.productUpdates,
        securityAlerts: input.securityAlerts,
      },
    });

    await tx.brokerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        publicContactPreference: input.publicContactPreference,
        showPublicProfile: input.showPublicProfile,
      },
      update: {
        publicContactPreference: input.publicContactPreference,
        showPublicProfile: input.showPublicProfile,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "broker.settings.update",
        entityType: "BrokerProfile",
        entityId: user.id,
        nextState: input,
      },
    });
  });

  return { updated: true };
}

export async function getPublicBrokerProfile(publicIdentifier: string) {
  if (!isDatabaseConfigured() || !publicIdentifier.trim()) return null;

  const bp = await prisma.brokerProfile.findFirst({
    where: {
      publicIdentifier: publicIdentifier.trim().toLowerCase(),
      showPublicProfile: true,
      user: { status: "ACTIVE", deletedAt: null },
    },
    select: {
      publicIdentifier: true,
      displayName: true,
      agencyName: true,
      city: true,
      bio: true,
      operatingAreas: true,
      reraRegistrationNo: true,
      publicContactPreference: true,
      verifiedAt: true,
      user: { select: { id: true, fullName: true, roles: true } },
    },
  });

  if (!bp || !bp.publicIdentifier) return null;
  // Broker access is granted automatically, so the role alone proves nothing: a review date must be stored.
  const isVerifiedBroker =
    bp.user.roles.includes("BROKER") && Boolean(bp.verifiedAt);

  const listings = await prisma.property.findMany({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      OR: [{ ownerId: bp.user.id }, { listedById: bp.user.id }],
    },
    orderBy: [{ publishedAt: "desc" }],
    take: 12,
    select: {
      id: true,
      slug: true,
      title: true,
      price: true,
      priceFrequency: true,
      location: { select: { city: true, locality: true } },
      propertyTypeDefinition: { select: { name: true } },
      propertyType: true,
      media: {
        where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { url: true },
      },
    },
  });

  return {
    publicIdentifier: bp.publicIdentifier,
    displayName: bp.displayName?.trim() || bp.user.fullName,
    agencyName: bp.agencyName,
    city: bp.city,
    bio: bp.bio,
    operatingAreas: bp.operatingAreas,
    reraRegistrationNo: isVerifiedBroker ? bp.reraRegistrationNo : null,
    isVerifiedBroker,
    publicContactPreference: bp.publicContactPreference ?? "ENQUIRY_AND_PHONE",
    activeListingsCount: listings.length,
    listings: listings.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      price: Number(item.price.toString()),
      priceFrequency: item.priceFrequency,
      city: item.location.city,
      locality: item.location.locality,
      propertyTypeName: item.propertyTypeDefinition?.name ?? item.propertyType,
      coverImageUrl: item.media[0]?.url ?? null,
    })),
  };
}

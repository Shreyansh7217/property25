import { createHmac } from "node:crypto";
import { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import { ownerAnalyticsQuerySchema } from "@/validations/owner-dashboard";

const VIEW_DEDUPLICATION_WINDOW_MS = 15 * 60 * 1000;

const BOT_USER_AGENT_REGEX =
  /bot|crawler|spider|slurp|headless|lighthouse|pagespeed|curl|wget|python-requests|go-http-client|node-fetch/i;

export interface DailyAnalyticsPoint {
  date: string;
  viewsCount: number;
  uniqueViewsCount: number;
}

export interface PropertyAnalyticsResult {
  propertyId: string;
  propertyTitle: string;
  propertySlug: string;
  referenceCode: string;
  status: string;
  rangeDays: number;
  totals: {
    viewsTotal: number;
    uniqueViewsTotal: number;
    periodViews: number;
    periodUniqueViews: number;
    enquiryCount: number;
    favoriteCount: number;
    siteVisitCount: number;
  };
  series: DailyAnalyticsPoint[];
}

export interface OwnerAnalyticsOverviewResult {
  rangeDays: number;
  totals: {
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
  }>;
}

export function isLikelyBotUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  return BOT_USER_AGENT_REGEX.test(userAgent);
}

export function getUtcDateOnly(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function computePrivacySafeVisitorHash(
  propertyId: string,
  viewerIdentifier: string
): string {
  const secret = process.env.SESSION_SECRET ?? "bhumisetu-analytics-ephemeral-salt";
  return createHmac("sha256", secret)
    .update(`${propertyId}|${viewerIdentifier}`)
    .digest("hex");
}

function getManagedPropertyScopeWhere(actor: AuthorizationActor): Prisma.PropertyWhereInput {
  const manageableOrgIds = actor.organizations
    .filter(
      (org) =>
        org.isActive &&
        hasPermission(actor, "property:manage_org_inventory", org.organizationId)
    )
    .map((org) => org.organizationId);

  return {
    deletedAt: null,
    OR: [
      { ownerId: actor.userId! },
      { listedById: actor.userId! },
      ...(manageableOrgIds.length > 0 ? [{ organizationId: { in: manageableOrgIds } }] : []),
      {
        assignments: {
          some: {
            assignedToUserId: actor.userId!,
            isActive: true,
            organization: {
              deletedAt: null,
              status: { not: "SUSPENDED" },
              memberships: { some: { userId: actor.userId!, status: "ACTIVE" } },
            },
          },
        },
      },
    ],
  };
}

export interface RecordQualifiedViewInput {
  propertyId: string;
  ownerId: string;
  listedById: string;
  status: string;
  isPreviewMode?: boolean;
  actor?: AuthorizationActor | null;
  viewerKey?: string | null;
  userAgent?: string | null;
  now?: Date;
}

export async function recordQualifiedPropertyView(
  input: RecordQualifiedViewInput
): Promise<{ recorded: boolean; uniqueCounted: boolean; reason?: string }> {
  if (!isDatabaseConfigured()) {
    return { recorded: false, uniqueCounted: false, reason: "db_unconfigured" };
  }
  if (input.isPreviewMode || input.status !== "ACTIVE") {
    return { recorded: false, uniqueCounted: false, reason: "non_public_or_preview" };
  }
  if (
    input.actor?.userId &&
    (input.actor.userId === input.ownerId || input.actor.userId === input.listedById)
  ) {
    return { recorded: false, uniqueCounted: false, reason: "owner_excluded" };
  }
  if (
    input.actor?.roles?.some((role) =>
      ["ADMIN", "SUPER_ADMIN", "MODERATOR"].includes(role)
    )
  ) {
    return { recorded: false, uniqueCounted: false, reason: "staff_excluded" };
  }
  if (isLikelyBotUserAgent(input.userAgent)) {
    return { recorded: false, uniqueCounted: false, reason: "bot_excluded" };
  }

  const now = input.now ?? new Date();
  const viewDate = getUtcDateOnly(now);
  const expiresAt = new Date(now.getTime() + VIEW_DEDUPLICATION_WINDOW_MS);
  const rawIdentity =
    input.actor?.userId ??
    (input.viewerKey?.trim() ? input.viewerKey.trim() : `ua:${input.userAgent?.slice(0, 120) || "anonymous"}`);
  const visitorHash = computePrivacySafeVisitorHash(input.propertyId, rawIdentity);

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.propertyViewDeduplication.findUnique({
        where: {
          propertyId_visitorHash_viewDate: {
            propertyId: input.propertyId,
            visitorHash,
            viewDate,
          },
        },
        select: { id: true, expiresAt: true },
      });

      let isUniqueToday = false;
      if (!existing) {
        await tx.propertyViewDeduplication.create({
          data: {
            propertyId: input.propertyId,
            visitorHash,
            viewDate,
            expiresAt,
          },
        });
        isUniqueToday = true;
      } else if (existing.expiresAt <= now) {
        const refreshed = await tx.propertyViewDeduplication.updateMany({
          where: { id: existing.id, expiresAt: { lte: now } },
          data: { expiresAt },
        });
        if (refreshed.count === 0) {
          return { recorded: false, uniqueCounted: false, reason: "deduplicated_window" };
        }
      } else {
        return { recorded: false, uniqueCounted: false, reason: "deduplicated_window" };
      }

      await tx.propertyAnalyticsDaily.upsert({
        where: {
          propertyId_date: {
            propertyId: input.propertyId,
            date: viewDate,
          },
        },
        update: {
          viewsCount: { increment: 1 },
          ...(isUniqueToday ? { uniqueViewsCount: { increment: 1 } } : {}),
        },
        create: {
          propertyId: input.propertyId,
          date: viewDate,
          viewsCount: 1,
          uniqueViewsCount: isUniqueToday ? 1 : 0,
        },
      });

      await tx.property.update({
        where: { id: input.propertyId },
        data: {
          viewsTotal: { increment: 1 },
          ...(isUniqueToday ? { uniqueViewsTotal: { increment: 1 } } : {}),
        },
      });

      return { recorded: true, uniqueCounted: isUniqueToday };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { recorded: false, uniqueCounted: false, reason: "concurrent_dedup" };
    }
    return { recorded: false, uniqueCounted: false, reason: "tracking_skipped" };
  }
}

export async function recordQualifiedPublicPropertyVisit(options: {
  propertyId: string;
  isPreviewMode?: boolean;
  actor?: AuthorizationActor | null;
  viewerKey?: string | null;
  userAgent?: string | null;
}) {
  if (!isDatabaseConfigured() || options.isPreviewMode) {
    return { recorded: false, uniqueCounted: false, reason: "skipped" };
  }
  const prop = await prisma.property.findUnique({
    where: { id: options.propertyId },
    select: {
      id: true,
      ownerId: true,
      listedById: true,
      status: true,
      deletedAt: true,
    },
  });
  if (!prop || prop.deletedAt !== null) {
    return { recorded: false, uniqueCounted: false, reason: "not_found" };
  }
  return recordQualifiedPropertyView({
    propertyId: prop.id,
    ownerId: prop.ownerId,
    listedById: prop.listedById,
    status: prop.status,
    isPreviewMode: options.isPreviewMode,
    actor: options.actor,
    viewerKey: options.viewerKey,
    userAgent: options.userAgent,
  });
}

function buildContinuousDateSeries(
  rangeDays: number,
  rows: Array<{ date: Date; viewsCount: number; uniqueViewsCount: number }>
): DailyAnalyticsPoint[] {
  const byDate = new Map<string, { viewsCount: number; uniqueViewsCount: number }>();
  for (const row of rows) {
    const key = row.date.toISOString().slice(0, 10);
    const current = byDate.get(key) ?? { viewsCount: 0, uniqueViewsCount: 0 };
    byDate.set(key, {
      viewsCount: current.viewsCount + row.viewsCount,
      uniqueViewsCount: current.uniqueViewsCount + row.uniqueViewsCount,
    });
  }

  const today = getUtcDateOnly();
  const points: DailyAnalyticsPoint[] = [];
  for (let i = rangeDays - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const stats = byDate.get(key) ?? { viewsCount: 0, uniqueViewsCount: 0 };
    points.push({
      date: key,
      viewsCount: stats.viewsCount,
      uniqueViewsCount: stats.uniqueViewsCount,
    });
  }
  return points;
}

export async function getOwnerPropertyAnalytics(
  actor: AuthorizationActor | null,
  propertyId: string,
  rawQuery?: unknown
): Promise<PropertyAnalyticsResult> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect property analytics.", 401, "UNAUTHENTICATED");
  }
  assertFutureModuleAvailable(actor, "Owner Property Analytics");
  const canViewAnalytics =
    actor.roles.some((r) =>
      ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "ADMIN", "SUPER_ADMIN"].includes(r)
    ) || actor.organizations.some((org) => org.isActive);
  if (!canViewAnalytics) {
    throw new AuthorizationError(
      "Owner or advertiser role is required to inspect listing analytics.",
      403,
      "FORBIDDEN"
    );
  }
  const query = ownerAnalyticsQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    throw new PropertyNotFoundError("Database connection is required for analytics.");
  }

  const scopeWhere = getManagedPropertyScopeWhere(actor);
  const property = await prisma.property.findFirst({
    where: {
      id: propertyId,
      ...(actor.roles.includes("SUPER_ADMIN") ? { deletedAt: null } : scopeWhere),
    },
    select: {
      id: true,
      title: true,
      slug: true,
      referenceCode: true,
      status: true,
      viewsTotal: true,
      uniqueViewsTotal: true,
      _count: {
        select: {
          enquiries: true,
          savedBy: true,
          siteVisits: true,
        },
      },
    },
  });

  if (!property) {
    throw new PropertyNotFoundError("Property listing was not found or access is restricted.");
  }

  const startDate = new Date(getUtcDateOnly().getTime() - (query.rangeDays - 1) * 86400000);
  const dailyRows = await prisma.propertyAnalyticsDaily.findMany({
    where: {
      propertyId: property.id,
      date: { gte: startDate },
    },
    orderBy: { date: "asc" },
    select: { date: true, viewsCount: true, uniqueViewsCount: true },
  });

  const series = buildContinuousDateSeries(query.rangeDays, dailyRows);
  const periodViews = series.reduce((acc, item) => acc + item.viewsCount, 0);
  const periodUniqueViews = series.reduce((acc, item) => acc + item.uniqueViewsCount, 0);

  return {
    propertyId: property.id,
    propertyTitle: property.title,
    propertySlug: property.slug,
    referenceCode: property.referenceCode,
    status: property.status,
    rangeDays: query.rangeDays,
    totals: {
      viewsTotal: property.viewsTotal,
      uniqueViewsTotal: property.uniqueViewsTotal,
      periodViews,
      periodUniqueViews,
      enquiryCount: property._count.enquiries,
      favoriteCount: property._count.savedBy,
      siteVisitCount: property._count.siteVisits,
    },
    series,
  };
}

export async function getOwnerAccountAnalyticsOverview(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
): Promise<OwnerAnalyticsOverviewResult> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect analytics.", 401, "UNAUTHENTICATED");
  }
  assertFutureModuleAvailable(actor, "Owner Property Analytics");
  const canViewAnalytics =
    actor.roles.some((r) =>
      ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "ADMIN", "SUPER_ADMIN"].includes(r)
    ) || actor.organizations.some((org) => org.isActive);
  if (!canViewAnalytics) {
    throw new AuthorizationError(
      "Owner or advertiser role is required to inspect account analytics.",
      403,
      "FORBIDDEN"
    );
  }
  const query = ownerAnalyticsQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return {
      rangeDays: query.rangeDays,
      totals: {
        viewsTotal: 0,
        uniqueViewsTotal: 0,
        periodViews: 0,
        periodUniqueViews: 0,
        enquiryCount: 0,
        favoriteCount: 0,
      },
      series: buildContinuousDateSeries(query.rangeDays, []),
      topProperties: [],
    };
  }

  const scopeWhere = getManagedPropertyScopeWhere(actor);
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
      _count: {
        select: {
          enquiries: true,
          savedBy: true,
        },
      },
    },
  });

  const propertyIds = properties.map((p) => p.id);
  const startDate = new Date(getUtcDateOnly().getTime() - (query.rangeDays - 1) * 86400000);
  const dailyRows = propertyIds.length
    ? await prisma.propertyAnalyticsDaily.findMany({
        where: {
          propertyId: { in: propertyIds },
          date: { gte: startDate },
        },
        orderBy: { date: "asc" },
        select: { date: true, viewsCount: true, uniqueViewsCount: true },
      })
    : [];

  const series = buildContinuousDateSeries(query.rangeDays, dailyRows);

  return {
    rangeDays: query.rangeDays,
    totals: {
      viewsTotal: properties.reduce((acc, p) => acc + p.viewsTotal, 0),
      uniqueViewsTotal: properties.reduce((acc, p) => acc + p.uniqueViewsTotal, 0),
      periodViews: series.reduce((acc, p) => acc + p.viewsCount, 0),
      periodUniqueViews: series.reduce((acc, p) => acc + p.uniqueViewsCount, 0),
      enquiryCount: properties.reduce((acc, p) => acc + p._count.enquiries, 0),
      favoriteCount: properties.reduce((acc, p) => acc + p._count.savedBy, 0),
    },
    series,
    topProperties: properties.slice(0, 5).map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      referenceCode: p.referenceCode,
      status: p.status,
      viewsTotal: p.viewsTotal,
      uniqueViewsTotal: p.uniqueViewsTotal,
      enquiryCount: p._count.enquiries,
      favoriteCount: p._count.savedBy,
    })),
  };
}

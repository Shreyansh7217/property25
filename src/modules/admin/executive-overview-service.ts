import { connectToMongoDB } from "@/lib/db/mongodb";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { hasPermission } from "@/lib/auth/rbac";
import {
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { EarlyAccessLead } from "@/modules/accounts/models";
import { ListingOrder } from "@/modules/listing-payments/models";

export type AdminReportingPeriod = "7d" | "30d" | "90d" | "all";

export function parseAdminReportingPeriod(raw?: string | null): AdminReportingPeriod {
  if (raw === "7d" || raw === "30d" || raw === "90d" || raw === "all") {
    return raw;
  }
  return "30d";
}

export function getReportingPeriodMeta(period: AdminReportingPeriod): {
  id: AdminReportingPeriod;
  label: string;
  shortLabel: string;
  since: Date | null;
  days: number | null;
} {
  const now = new Date();
  switch (period) {
    case "7d":
      return {
        id: "7d",
        label: "Last 7 days",
        shortLabel: "7D",
        since: new Date(now.getTime() - 7 * 86_400_000),
        days: 7,
      };
    case "30d":
      return {
        id: "30d",
        label: "Last 30 days",
        shortLabel: "30D",
        since: new Date(now.getTime() - 30 * 86_400_000),
        days: 30,
      };
    case "90d":
      return {
        id: "90d",
        label: "Last 90 days",
        shortLabel: "90D",
        since: new Date(now.getTime() - 90 * 86_400_000),
        days: 90,
      };
    case "all":
      return {
        id: "all",
        label: "All time",
        shortLabel: "All",
        since: null,
        days: null,
      };
  }
}

export interface ExecutiveAttentionItem {
  id: string;
  category: string;
  title: string;
  count: number;
  urgency: "high" | "normal";
  href: string;
  ctaLabel: string;
}

export interface ExecutiveModerationPreviewItem {
  id: string;
  title: string;
  referenceCode: string;
  category: string;
  transactionType: string;
  status: string;
  price: number;
  city: string;
  locality: string;
  submitterName: string;
  thumbnailUrl: string | null;
  updatedAt: string;
}

export interface ExecutiveVerificationPreviewItem {
  id: string;
  userId: string;
  fullName: string;
  verificationType: string;
  status: string;
  submittedAt: string | null;
}

export interface ExecutiveEnquiryPreviewItem {
  id: string;
  propertyTitle: string | null;
  propertyReferenceCode: string | null;
  senderLabel: string;
  enquiryTypeLabel: string;
  status: string;
  createdAt: string;
}

export interface ExecutiveTransactionPreviewItem {
  id: string;
  reference: string;
  accountType: "BROKER" | "OWNER";
  purchaseKind: "INITIAL" | "RENEWAL";
  propertyCount: number;
  totalPaise: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface ExecutiveCityDistributionItem {
  city: string;
  totalProperties: number;
  activeProperties: number;
}

export interface ExecutiveActivityItem {
  id: string;
  action: string;
  entityType: string;
  actorName: string;
  createdAt: string;
}

export interface ExecutiveGrowthBucket {
  bucketKey: string;
  label: string;
  properties: number;
  enquiries: number;
  users: number;
}

export interface AdminExecutiveOverviewDto {
  period: AdminReportingPeriod;
  periodLabel: string;
  fetchedAtIso: string;
  databaseAvailable: boolean;
  permissions: {
    canModerateProperties: boolean;
    canViewUsers: boolean;
    canReviewVerifications: boolean;
    canViewFinancials: boolean;
    canViewAuditLogs: boolean;
    canAccessSupport: boolean;
    canManageCms: boolean;
  };
  attentionItems: ExecutiveAttentionItem[];
  users: {
    available: boolean;
    totalRegistered: number;
    activeUsers: number;
    emailVerifiedUsers: number;
    newInPeriod: number;
    roleDistribution: Array<{
      id: string;
      label: string;
      count: number;
      href: string;
    }>;
    multiRoleNote: string;
  };
  properties: {
    available: boolean;
    total: number;
    active: number;
    pendingModeration: number;
    changesRequested: number;
    drafts: number;
    rejected: number;
    pausedOrExpired: number;
    newInPeriod: number;
    totalProjects: number;
    pendingProjects: number;
    categoryBreakdown: Array<{
      id: string;
      label: string;
      count: number;
      href: string;
    }>;
    moderationQueue: ExecutiveModerationPreviewItem[];
  };
  verifications: {
    available: boolean;
    pendingCount: number;
    queue: ExecutiveVerificationPreviewItem[];
  };
  leadsAndEnquiries: {
    available: boolean;
    totalEnquiries: number;
    newEnquiries: number;
    enquiriesInPeriod: number;
    listingRequests: number;
    callbackRequests: number;
    totalLeads: number;
    assignedLeads: number;
    unassignedLeads: number;
    convertedLeads: number;
    recentEnquiries: ExecutiveEnquiryPreviewItem[];
  };
  commercial: {
    available: boolean;
    currency: "INR";
    capturedCount: number;
    pendingCount: number;
    failedCount: number;
    refundedCount: number;
    grossCapturedPaise: number;
    refundedPaise: number;
    netCapturedPaise: number;
    brokerRevenuePaise: number;
    ownerRevenuePaise: number;
    recentTransactions: ExecutiveTransactionPreviewItem[];
  };
  earlyAccessOffer: {
    available: boolean;
    campaignEnabled: boolean;
    offerPriceInr: number;
    totalRegistrations: number;
    periodRegistrations: number;
    consentedCount: number;
    newCount: number;
    contactedCount: number;
  };
  supportAndContent: {
    available: boolean;
    openSupportTickets: number;
    publishedCmsPages: number;
    draftCmsPages: number;
    totalCmsPages: number;
    publishedArticles: number;
    totalMediaAssets: number;
  };
  growthSeries: {
    available: boolean;
    hasObservedActivity: boolean;
    buckets: ExecutiveGrowthBucket[];
  };
  locations: {
    available: boolean;
    activeCitiesCount: number;
    topCities: ExecutiveCityDistributionItem[];
  };
  recentActivity: {
    available: boolean;
    items: ExecutiveActivityItem[];
  };
}

function formatIstBucketLabel(date: Date, mode: "day" | "month"): string {
  try {
    if (mode === "month") {
      return new Intl.DateTimeFormat("en-IN", {
        month: "short",
        year: "2-digit",
        timeZone: "Asia/Kolkata",
      }).format(date);
    }
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function buildGrowthSeriesBuckets(
  period: AdminReportingPeriod,
  propertyDates: Date[],
  enquiryDates: Date[],
  userDates: Date[],
  now = new Date()
): { hasObservedActivity: boolean; buckets: ExecutiveGrowthBucket[] } {
  const bucketCount = period === "7d" ? 7 : period === "30d" ? 10 : period === "90d" ? 9 : 6;
  const stepDays = period === "7d" ? 1 : period === "30d" ? 3 : period === "90d" ? 10 : 30;
  const totalWindowMs = bucketCount * stepDays * 86_400_000;
  const startMs = now.getTime() - totalWindowMs;

  const buckets: ExecutiveGrowthBucket[] = Array.from({ length: bucketCount }, (_, idx) => {
    const bucketEnd = new Date(startMs + (idx + 1) * stepDays * 86_400_000);
    return {
      bucketKey: `b-${idx}`,
      label: formatIstBucketLabel(bucketEnd, period === "all" ? "month" : "day"),
      properties: 0,
      enquiries: 0,
      users: 0,
    };
  });

  const assign = (dates: Date[], field: "properties" | "enquiries" | "users") => {
    for (const d of dates) {
      const ms = d.getTime();
      if (Number.isNaN(ms)) continue;
      if (ms < startMs) {
        if (period === "all" && buckets[0]) {
          buckets[0][field] += 1;
        }
        continue;
      }
      const rawIdx = Math.floor((ms - startMs) / (stepDays * 86_400_000));
      const idx = Math.min(buckets.length - 1, Math.max(0, rawIdx));
      if (buckets[idx]) {
        buckets[idx][field] += 1;
      }
    }
  };

  assign(propertyDates, "properties");
  assign(enquiryDates, "enquiries");
  assign(userDates, "users");

  const hasObservedActivity = buckets.some(
    (b) => b.properties > 0 || b.enquiries > 0 || b.users > 0
  );

  return { hasObservedActivity, buckets };
}

export async function getAdminExecutiveOverview(
  actor: AuthorizationActor,
  rawPeriod?: string | null
): Promise<AdminExecutiveOverviewDto> {
  assertPermission(actor, "admin:access_dashboard");

  const period = parseAdminReportingPeriod(rawPeriod);
  const periodMeta = getReportingPeriodMeta(period);
  const fetchedAtIso = new Date().toISOString();

  const permissions = {
    canModerateProperties: hasPermission(actor, "property:moderate"),
    canViewUsers: hasPermission(actor, "admin:view_users"),
    canReviewVerifications: hasPermission(actor, "admin:review_business_verifications"),
    canViewFinancials:
      hasPermission(actor, "admin:manage_system_settings") ||
      actor.roles.includes("SUPER_ADMIN") ||
      actor.roles.includes("ADMIN"),
    canViewAuditLogs: hasPermission(actor, "admin:view_audit_logs"),
    canAccessSupport: hasPermission(actor, "support:access_tickets"),
    canManageCms: hasPermission(actor, "admin:manage_cms_content"),
  };

  const emptyResult: AdminExecutiveOverviewDto = {
    period,
    periodLabel: periodMeta.label,
    fetchedAtIso,
    databaseAvailable: false,
    permissions,
    attentionItems: [],
    users: {
      available: false,
      totalRegistered: 0,
      activeUsers: 0,
      emailVerifiedUsers: 0,
      newInPeriod: 0,
      roleDistribution: [],
      multiRoleNote:
        "Accounts on Property25 can hold multiple active roles (for example Buyer + Property Owner), so role bars reflect active role assignments rather than mutually exclusive slices.",
    },
    properties: {
      available: false,
      total: 0,
      active: 0,
      pendingModeration: 0,
      changesRequested: 0,
      drafts: 0,
      rejected: 0,
      pausedOrExpired: 0,
      newInPeriod: 0,
      totalProjects: 0,
      pendingProjects: 0,
      categoryBreakdown: [],
      moderationQueue: [],
    },
    verifications: {
      available: false,
      pendingCount: 0,
      queue: [],
    },
    leadsAndEnquiries: {
      available: false,
      totalEnquiries: 0,
      newEnquiries: 0,
      enquiriesInPeriod: 0,
      listingRequests: 0,
      callbackRequests: 0,
      totalLeads: 0,
      assignedLeads: 0,
      unassignedLeads: 0,
      convertedLeads: 0,
      recentEnquiries: [],
    },
    commercial: {
      available: false,
      currency: "INR",
      capturedCount: 0,
      pendingCount: 0,
      failedCount: 0,
      refundedCount: 0,
      grossCapturedPaise: 0,
      refundedPaise: 0,
      netCapturedPaise: 0,
      brokerRevenuePaise: 0,
      ownerRevenuePaise: 0,
      recentTransactions: [],
    },
    earlyAccessOffer: {
      available: false,
      campaignEnabled: false,
      offerPriceInr: 25,
      totalRegistrations: 0,
      periodRegistrations: 0,
      consentedCount: 0,
      newCount: 0,
      contactedCount: 0,
    },
    supportAndContent: {
      available: false,
      openSupportTickets: 0,
      publishedCmsPages: 0,
      draftCmsPages: 0,
      totalCmsPages: 0,
      publishedArticles: 0,
      totalMediaAssets: 0,
    },
    growthSeries: {
      available: false,
      hasObservedActivity: false,
      buckets: [],
    },
    locations: {
      available: false,
      activeCitiesCount: 0,
      topCities: [],
    },
    recentActivity: {
      available: false,
      items: [],
    },
  };

  if (!isDatabaseConfigured()) {
    return emptyResult;
  }

  const sinceFilter = periodMeta.since ? { gte: periodMeta.since } : undefined;
  const chartSince = periodMeta.since ?? new Date(Date.now() - 180 * 86_400_000);

  const safe = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch {
      return fallback;
    }
  };

  await safe(() => connectToMongoDB(), undefined);

  // Domain 1: Users & Role Distribution
  const usersPromise = permissions.canViewUsers
    ? safe(async () => {
        const [
          totalRegistered,
          activeUsers,
          emailVerifiedUsers,
          newInPeriod,
          buyersAndTenants,
          owners,
          brokers,
          builders,
          staffAdmins,
          userDateRows,
        ] = await Promise.all([
          prisma.user.count({ where: { deletedAt: null } }),
          prisma.user.count({ where: { deletedAt: null, status: "ACTIVE" } }),
          prisma.user.count({
            where: { deletedAt: null, emailVerifiedAt: { not: null } },
          }),
          sinceFilter
            ? prisma.user.count({
                where: { deletedAt: null, createdAt: sinceFilter },
              })
            : prisma.user.count({ where: { deletedAt: null } }),
          prisma.roleAssignment.count({
            where: { status: "ACTIVE", role: { in: ["BUYER", "TENANT"] } },
          }),
          prisma.roleAssignment.count({
            where: { status: "ACTIVE", role: "OWNER" },
          }),
          prisma.roleAssignment.count({
            where: { status: "ACTIVE", role: { in: ["BROKER", "AGENCY_ADMIN"] } },
          }),
          prisma.roleAssignment.count({
            where: { status: "ACTIVE", role: { in: ["BUILDER", "BUILDER_STAFF"] } },
          }),
          prisma.roleAssignment.count({
            where: {
              status: "ACTIVE",
              role: { in: ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT_STAFF"] },
            },
          }),
          prisma.user.findMany({
            where: { deletedAt: null, createdAt: { gte: chartSince } },
            select: { createdAt: true },
            take: 1000,
          }),
        ]);

        return {
          available: true,
          totalRegistered,
          activeUsers,
          emailVerifiedUsers,
          newInPeriod,
          roleDistribution: [
            {
              id: "buyers-tenants",
              label: "Buyers & Tenants",
              count: buyersAndTenants,
              href: "/admin/users?role=BUYER",
            },
            {
              id: "owners",
              label: "Property Owners",
              count: owners,
              href: "/admin/users/owners",
            },
            {
              id: "brokers",
              label: "Brokers & Agencies",
              count: brokers,
              href: "/admin/users/brokers",
            },
            {
              id: "builders",
              label: "Builders & Developers",
              count: builders,
              href: "/admin/developers",
            },
            {
              id: "admin-staff",
              label: "Admin & Moderation Staff",
              count: staffAdmins,
              href: "/admin/users?role=ADMIN",
            },
          ],
          userDates: userDateRows.map((u) => new Date(u.createdAt)),
        };
      }, null)
    : Promise.resolve(null);

  // Domain 2: Properties, Moderation Queue, Projects & Cities
  const propertiesPromise = safe(async () => {
    const [
      total,
      active,
      pendingModeration,
      changesRequested,
      drafts,
      rejected,
      pausedOrExpired,
      newInPeriod,
      resSale,
      resRent,
      commercialCount,
      plotCount,
      totalProjects,
      pendingProjects,
      pendingRows,
      propertyCityRows,
      activeCitiesCount,
      propertyDateRows,
    ] = await Promise.all([
      prisma.property.count({ where: { deletedAt: null } }),
      prisma.property.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      prisma.property.count({
        where: { deletedAt: null, status: "PENDING_MODERATION" },
      }),
      prisma.property.count({
        where: { deletedAt: null, status: "CHANGES_REQUESTED" },
      }),
      prisma.property.count({ where: { deletedAt: null, status: "DRAFT" } }),
      prisma.property.count({ where: { deletedAt: null, status: "REJECTED" } }),
      prisma.property.count({
        where: {
          deletedAt: null,
          status: { in: ["PAUSED", "EXPIRED", "ARCHIVED"] },
        },
      }),
      sinceFilter
        ? prisma.property.count({
            where: { deletedAt: null, createdAt: sinceFilter },
          })
        : prisma.property.count({ where: { deletedAt: null } }),
      prisma.property.count({
        where: {
          deletedAt: null,
          category: "RESIDENTIAL",
          transactionType: "BUY",
        },
      }),
      prisma.property.count({
        where: {
          deletedAt: null,
          category: "RESIDENTIAL",
          transactionType: { in: ["RENT", "PG"] },
        },
      }),
      prisma.property.count({
        where: { deletedAt: null, category: "COMMERCIAL" },
      }),
      prisma.property.count({
        where: { deletedAt: null, category: { in: ["PLOT_LAND", "LAND", "PLOT"] } },
      }),
      prisma.project.count(),
      prisma.project.count({
        where: { status: { in: ["DRAFT", "PENDING_APPROVAL", "UNDER_REVIEW"] } },
      }),
      prisma.property.findMany({
        where: {
          deletedAt: null,
          status: { in: ["PENDING_MODERATION", "CHANGES_REQUESTED"] },
        },
        orderBy: [{ updatedAt: "desc" }],
        take: 6,
        select: {
          id: true,
          title: true,
          referenceCode: true,
          category: true,
          transactionType: true,
          status: true,
          price: true,
          updatedAt: true,
          location: { select: { city: true, locality: true } },
          owner: { select: { fullName: true } },
          media: {
            take: 1,
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            select: { url: true },
          },
        },
      }),
      prisma.property.findMany({
        where: { deletedAt: null },
        select: {
          status: true,
          location: { select: { city: true } },
        },
        take: 2500,
      }),
      prisma.city.count({ where: { isActive: true } }),
      prisma.property.findMany({
        where: { deletedAt: null, createdAt: { gte: chartSince } },
        select: { createdAt: true },
        take: 1500,
      }),
    ]);

    // Aggregate top cities cleanly from real persisted locations
    const cityMap = new Map<string, { total: number; active: number }>();
    for (const row of propertyCityRows) {
      const cityName = row.location?.city?.trim();
      if (!cityName) continue;
      const entry = cityMap.get(cityName) ?? { total: 0, active: 0 };
      entry.total += 1;
      if (row.status === "ACTIVE") entry.active += 1;
      cityMap.set(cityName, entry);
    }

    const topCities: ExecutiveCityDistributionItem[] = Array.from(cityMap.entries())
      .map(([city, stats]) => ({
        city,
        totalProperties: stats.total,
        activeProperties: stats.active,
      }))
      .sort((a, b) => b.totalProperties - a.totalProperties)
      .slice(0, 6);

    const moderationQueue: ExecutiveModerationPreviewItem[] = pendingRows.map(
      (row) => ({
        id: row.id,
        title: row.title,
        referenceCode: row.referenceCode,
        category: row.category,
        transactionType: row.transactionType,
        status: row.status,
        price: Number(row.price ?? 0),
        city: row.location?.city ?? "—",
        locality: row.location?.locality ?? "—",
        submitterName: row.owner?.fullName ?? "Marketplace Advertiser",
        thumbnailUrl: row.media?.[0]?.url ?? null,
        updatedAt: new Date(row.updatedAt).toISOString(),
      })
    );

    return {
      available: true,
      total,
      active,
      pendingModeration,
      changesRequested,
      drafts,
      rejected,
      pausedOrExpired,
      newInPeriod,
      totalProjects,
      pendingProjects,
      categoryBreakdown: [
        {
          id: "res-sale",
          label: "Residential Sale",
          count: resSale,
          href: "/admin/properties?category=RESIDENTIAL",
        },
        {
          id: "res-rent",
          label: "Residential Rent & PG",
          count: resRent,
          href: "/admin/properties?transactionType=RENT",
        },
        {
          id: "commercial",
          label: "Commercial",
          count: commercialCount,
          href: "/admin/properties?category=COMMERCIAL",
        },
        {
          id: "plots-land",
          label: "Plots & Land",
          count: plotCount,
          href: "/admin/properties?category=PLOT_LAND",
        },
        {
          id: "projects",
          label: "New Projects",
          count: totalProjects,
          href: "/admin/projects",
        },
      ],
      moderationQueue,
      topCities,
      activeCitiesCount,
      propertyDates: propertyDateRows.map((p) => new Date(p.createdAt)),
    };
  }, null);

  // Domain 3: Business Verifications Queue (No Aadhaar/PAN/Doc exposure)
  const verificationsPromise = permissions.canReviewVerifications
    ? safe(async () => {
        const [pendingCount, rows] = await Promise.all([
          prisma.businessVerification.count({
            where: { status: "PENDING_REVIEW" },
          }),
          prisma.businessVerification.findMany({
            where: { status: "PENDING_REVIEW" },
            orderBy: [{ submittedAt: "desc" }],
            take: 5,
            select: {
              id: true,
              userId: true,
              type: true,
              status: true,
              submittedAt: true,
              user: { select: { fullName: true } },
            },
          }),
        ]);

        return {
          available: true,
          pendingCount,
          queue: rows.map((r) => ({
            id: r.id,
            userId: r.userId,
            fullName: r.user?.fullName ?? "Applicant Account",
            verificationType: r.type,
            status: r.status,
            submittedAt: r.submittedAt ? new Date(r.submittedAt).toISOString() : null,
          })),
        };
      }, null)
    : Promise.resolve(null);

  // Domain 4: Leads & Customer Enquiries (Strictly Separated)
  const leadsEnquiriesPromise = safe(async () => {
    const [
      totalEnquiries,
      newEnquiries,
      enquiriesInPeriod,
      listingRequests,
      callbackRequests,
      totalLeads,
      assignedLeads,
      convertedLeads,
      recentRows,
      enquiryDateRows,
    ] = await Promise.all([
      prisma.enquiry.count(),
      prisma.enquiry.count({ where: { status: "NEW" } }),
      sinceFilter
        ? prisma.enquiry.count({ where: { createdAt: sinceFilter } })
        : prisma.enquiry.count(),
      prisma.enquiry.count({ where: { source: "LISTING_REQUEST" } }),
      prisma.enquiry.count({
        where: { intent: "CALLBACK_REQUEST", source: { not: "LISTING_REQUEST" } },
      }),
      prisma.lead.count(),
      prisma.lead.count({ where: { assignedToId: { not: null } } }),
      prisma.lead.count({ where: { status: "CLOSED_WON" } }),
      prisma.enquiry.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 5,
        select: {
          id: true,
          guestName: true,
          intent: true,
          source: true,
          status: true,
          createdAt: true,
          property: { select: { title: true, referenceCode: true } },
        },
      }),
      prisma.enquiry.findMany({
        where: { createdAt: { gte: chartSince } },
        select: { createdAt: true },
        take: 1500,
      }),
    ]);

    return {
      available: true,
      totalEnquiries,
      newEnquiries,
      enquiriesInPeriod,
      listingRequests,
      callbackRequests,
      totalLeads,
      assignedLeads,
      unassignedLeads: Math.max(0, totalLeads - assignedLeads),
      convertedLeads,
      recentEnquiries: recentRows.map((e) => ({
        id: e.id,
        propertyTitle: e.property?.title ?? null,
        propertyReferenceCode: e.property?.referenceCode ?? null,
        senderLabel: e.guestName?.trim() || "Marketplace Visitor",
        enquiryTypeLabel:
          e.source === "LISTING_REQUEST"
            ? "Listing Request"
            : e.intent === "CALLBACK_REQUEST"
              ? "Callback Request"
              : e.intent === "SITE_VISIT_REQUEST"
                ? "Site Visit"
                : "Property Enquiry",
        status: e.status,
        createdAt: new Date(e.createdAt).toISOString(),
      })),
      enquiryDates: enquiryDateRows.map((e) => new Date(e.createdAt)),
    };
  }, null);

  // Domain 5: Commercial Performance & Verified Razorpay Listing Orders
  const commercialPromise = permissions.canViewFinancials
    ? safe(async () => {
        const periodQuery = periodMeta.since
          ? { createdAt: { $gte: periodMeta.since } }
          : {};
        const [allPeriodOrders, recentOrders] = await Promise.all([
          ListingOrder.find(periodQuery)
            .select("status accountType purchaseKind totalPaise currency")
            .lean(),
          ListingOrder.find({})
            .sort({ createdAt: -1 })
            .limit(6)
            .select(
              "_id razorpayOrderId accountType purchaseKind propertyIds totalPaise currency status createdAt"
            )
            .lean(),
        ]);

        let capturedCount = 0;
        let pendingCount = 0;
        let failedCount = 0;
        let refundedCount = 0;
        let grossCapturedPaise = 0;
        let refundedPaise = 0;
        let brokerRevenuePaise = 0;
        let ownerRevenuePaise = 0;

        for (const ord of allPeriodOrders) {
          const amount = Number(ord.totalPaise ?? 0);
          if (ord.status === "CAPTURED") {
            capturedCount += 1;
            grossCapturedPaise += amount;
            if (ord.accountType === "OWNER") {
              ownerRevenuePaise += amount;
            } else {
              brokerRevenuePaise += amount;
            }
          } else if (ord.status === "PENDING" || ord.status === "CREATING") {
            pendingCount += 1;
          } else if (ord.status === "FAILED") {
            failedCount += 1;
          } else if (
            ord.status === "REFUNDED" ||
            ord.status === "PARTIALLY_REFUNDED"
          ) {
            refundedCount += 1;
            refundedPaise += amount;
          }
        }

        const recentTransactions: ExecutiveTransactionPreviewItem[] =
          recentOrders.map((ord) => ({
            id: String(ord._id),
            reference:
              typeof ord.razorpayOrderId === "string" && ord.razorpayOrderId
                ? ord.razorpayOrderId
                : `ORD-${String(ord._id).slice(0, 8).toUpperCase()}`,
            accountType: ord.accountType === "OWNER" ? "OWNER" : "BROKER",
            purchaseKind:
              ord.purchaseKind === "RENEWAL" ? "RENEWAL" : "INITIAL",
            propertyCount: Array.isArray(ord.propertyIds)
              ? ord.propertyIds.length
              : 0,
            totalPaise: Number(ord.totalPaise ?? 0),
            currency: ord.currency || "INR",
            status: String(ord.status),
            createdAt: ord.createdAt
              ? new Date(ord.createdAt).toISOString()
              : fetchedAtIso,
          }));

        return {
          available: true,
          currency: "INR" as const,
          capturedCount,
          pendingCount,
          failedCount,
          refundedCount,
          grossCapturedPaise,
          refundedPaise,
          netCapturedPaise: Math.max(0, grossCapturedPaise - refundedPaise),
          brokerRevenuePaise,
          ownerRevenuePaise,
          recentTransactions,
        };
      }, null)
    : Promise.resolve(null);

  // Domain 6: ₹25 Early Access Offer Summary
  const earlyAccessPromise = permissions.canViewUsers
    ? safe(async () => {
        const [config, totalRegistrations, periodRegistrations, consentedCount, newCount, contactedCount] =
          await Promise.all([
            getEarlyAccessCampaignConfig(),
            EarlyAccessLead.countDocuments({}),
            periodMeta.since
              ? EarlyAccessLead.countDocuments({
                  registeredAt: { $gte: periodMeta.since },
                })
              : EarlyAccessLead.countDocuments({}),
            EarlyAccessLead.countDocuments({ consentStatus: true }),
            EarlyAccessLead.countDocuments({ leadStatus: "NEW" }),
            EarlyAccessLead.countDocuments({
              leadStatus: { $in: ["CONTACTED", "INTERESTED", "CONVERTED"] },
            }),
          ]);

        return {
          available: true,
          campaignEnabled: config.enabled,
          offerPriceInr: config.offerPrice,
          totalRegistrations,
          periodRegistrations,
          consentedCount,
          newCount,
          contactedCount,
        };
      }, null)
    : Promise.resolve(null);

  // Domain 7: Support Tickets & CMS Content Health
  const supportCmsPromise = safe(async () => {
    const [
      openSupportTickets,
      publishedCmsPages,
      draftCmsPages,
      totalCmsPages,
      publishedArticles,
      totalMediaAssets,
    ] = await Promise.all([
      permissions.canAccessSupport
        ? prisma.supportTicket.count({
            where: { status: { in: ["OPEN", "IN_PROGRESS", "PENDING"] } },
          })
        : Promise.resolve(0),
      prisma.cmsPage.count({ where: { status: "PUBLISHED" } }),
      prisma.cmsPage.count({ where: { status: "DRAFT" } }),
      prisma.cmsPage.count(),
      prisma.editorialArticle.count({ where: { status: "PUBLISHED" } }),
      prisma.cmsAsset.count({ where: { deletedAt: null } }),
    ]);

    return {
      available: true,
      openSupportTickets,
      publishedCmsPages,
      draftCmsPages,
      totalCmsPages,
      publishedArticles,
      totalMediaAssets,
    };
  }, null);

  // Domain 8: Recent Administrative Activity (Audit Trail Preview)
  const auditPromise = permissions.canViewAuditLogs
    ? safe(async () => {
        const logs = await prisma.auditLog.findMany({
          orderBy: [{ createdAt: "desc" }],
          take: 8,
          select: {
            id: true,
            action: true,
            entityType: true,
            createdAt: true,
            actor: { select: { fullName: true } },
          },
        });
        return {
          available: true,
          items: logs.map((log) => ({
            id: log.id,
            action: log.action,
            entityType: log.entityType,
            actorName: log.actor?.fullName ?? "System",
            createdAt: new Date(log.createdAt).toISOString(),
          })),
        };
      }, null)
    : Promise.resolve(null);

  const [
    usersData,
    propertiesData,
    verificationsData,
    leadsEnquiriesData,
    commercialData,
    earlyAccessData,
    supportCmsData,
    auditData,
  ] = await Promise.all([
    usersPromise,
    propertiesPromise,
    verificationsPromise,
    leadsEnquiriesPromise,
    commercialPromise,
    earlyAccessPromise,
    supportCmsPromise,
    auditPromise,
  ]);

  const anyAvailable = Boolean(
    usersData ||
      propertiesData ||
      verificationsData ||
      leadsEnquiriesData ||
      commercialData ||
      supportCmsData
  );

  if (!anyAvailable) {
    return emptyResult;
  }

  // Assemble Operational Attention Center strictly from real non-zero pending queues
  const attentionItems: ExecutiveAttentionItem[] = [];
  if (
    permissions.canModerateProperties &&
    propertiesData &&
    propertiesData.pendingModeration + propertiesData.changesRequested > 0
  ) {
    const count =
      propertiesData.pendingModeration + propertiesData.changesRequested;
    attentionItems.push({
      id: "attn-properties-moderation",
      category: "Moderation",
      title: `${count} ${count === 1 ? "property" : "properties"} awaiting moderation review`,
      count,
      urgency: propertiesData.pendingModeration > 0 ? "high" : "normal",
      href: "/admin/properties/pending",
      ctaLabel: "Review Queue",
    });
  }
  if (
    permissions.canReviewVerifications &&
    verificationsData &&
    verificationsData.pendingCount > 0
  ) {
    attentionItems.push({
      id: "attn-verifications",
      category: "Verifications",
      title: `${verificationsData.pendingCount} business verification ${
        verificationsData.pendingCount === 1 ? "request" : "requests"
      } pending`,
      count: verificationsData.pendingCount,
      urgency: "high",
      href: "/admin/verifications",
      ctaLabel: "Review Requests",
    });
  }
  if (
    permissions.canModerateProperties &&
    propertiesData &&
    propertiesData.pendingProjects > 0
  ) {
    attentionItems.push({
      id: "attn-projects",
      category: "Projects",
      title: `${propertiesData.pendingProjects} developer ${
        propertiesData.pendingProjects === 1 ? "project" : "projects"
      } awaiting publication`,
      count: propertiesData.pendingProjects,
      urgency: "normal",
      href: "/admin/projects",
      ctaLabel: "Inspect Projects",
    });
  }
  if (
    permissions.canAccessSupport &&
    supportCmsData &&
    supportCmsData.openSupportTickets > 0
  ) {
    attentionItems.push({
      id: "attn-support",
      category: "Support",
      title: `${supportCmsData.openSupportTickets} unresolved support ${
        supportCmsData.openSupportTickets === 1 ? "ticket" : "tickets"
      }`,
      count: supportCmsData.openSupportTickets,
      urgency: "high",
      href: "/admin/support/tickets",
      ctaLabel: "Open Desk",
    });
  }
  if (leadsEnquiriesData && leadsEnquiriesData.newEnquiries > 0) {
    attentionItems.push({
      id: "attn-enquiries",
      category: "Enquiries",
      title: `${leadsEnquiriesData.newEnquiries} new buyer ${
        leadsEnquiriesData.newEnquiries === 1 ? "enquiry" : "enquiries"
      } awaiting first response`,
      count: leadsEnquiriesData.newEnquiries,
      urgency: "normal",
      href: "/admin/enquiries?status=NEW",
      ctaLabel: "Open Inbox",
    });
  }
  if (
    permissions.canViewFinancials &&
    commercialData &&
    commercialData.failedCount + commercialData.pendingCount > 0
  ) {
    const issueCount = commercialData.failedCount + commercialData.pendingCount;
    attentionItems.push({
      id: "attn-payments",
      category: "Payments",
      title: `${issueCount} pending or failed listing payment ${
        issueCount === 1 ? "order" : "orders"
      }`,
      count: issueCount,
      urgency: commercialData.failedCount > 0 ? "high" : "normal",
      href: "/admin/payments",
      ctaLabel: "Inspect Ledger",
    });
  }

  const growthResult = buildGrowthSeriesBuckets(
    period,
    propertiesData?.propertyDates ?? [],
    leadsEnquiriesData?.enquiryDates ?? [],
    usersData?.userDates ?? []
  );

  return {
    period,
    periodLabel: periodMeta.label,
    fetchedAtIso,
    databaseAvailable: true,
    permissions,
    attentionItems,
    users: usersData
      ? {
          available: true,
          totalRegistered: usersData.totalRegistered,
          activeUsers: usersData.activeUsers,
          emailVerifiedUsers: usersData.emailVerifiedUsers,
          newInPeriod: usersData.newInPeriod,
          roleDistribution: usersData.roleDistribution,
          multiRoleNote: emptyResult.users.multiRoleNote,
        }
      : emptyResult.users,
    properties: propertiesData
      ? {
          available: true,
          total: propertiesData.total,
          active: propertiesData.active,
          pendingModeration: propertiesData.pendingModeration,
          changesRequested: propertiesData.changesRequested,
          drafts: propertiesData.drafts,
          rejected: propertiesData.rejected,
          pausedOrExpired: propertiesData.pausedOrExpired,
          newInPeriod: propertiesData.newInPeriod,
          totalProjects: propertiesData.totalProjects,
          pendingProjects: propertiesData.pendingProjects,
          categoryBreakdown: propertiesData.categoryBreakdown,
          moderationQueue: propertiesData.moderationQueue,
        }
      : emptyResult.properties,
    verifications: verificationsData ?? emptyResult.verifications,
    leadsAndEnquiries: leadsEnquiriesData
      ? {
          available: true,
          totalEnquiries: leadsEnquiriesData.totalEnquiries,
          newEnquiries: leadsEnquiriesData.newEnquiries,
          enquiriesInPeriod: leadsEnquiriesData.enquiriesInPeriod,
          listingRequests: leadsEnquiriesData.listingRequests,
          callbackRequests: leadsEnquiriesData.callbackRequests,
          totalLeads: leadsEnquiriesData.totalLeads,
          assignedLeads: leadsEnquiriesData.assignedLeads,
          unassignedLeads: leadsEnquiriesData.unassignedLeads,
          convertedLeads: leadsEnquiriesData.convertedLeads,
          recentEnquiries: leadsEnquiriesData.recentEnquiries,
        }
      : emptyResult.leadsAndEnquiries,
    commercial: commercialData ?? emptyResult.commercial,
    earlyAccessOffer: earlyAccessData ?? emptyResult.earlyAccessOffer,
    supportAndContent: supportCmsData ?? emptyResult.supportAndContent,
    growthSeries: {
      available: Boolean(propertiesData || leadsEnquiriesData || usersData),
      hasObservedActivity: growthResult.hasObservedActivity,
      buckets: growthResult.buckets,
    },
    locations: propertiesData
      ? {
          available: true,
          activeCitiesCount: propertiesData.activeCitiesCount,
          topCities: propertiesData.topCities,
        }
      : emptyResult.locations,
    recentActivity: auditData ?? emptyResult.recentActivity,
  };
}

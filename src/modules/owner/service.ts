import { Prisma, type ListingStatus } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { normalizePhoneNumber } from "@/validations/auth";
import { getPublishedOwnerDashboardCmsConfig } from "@/modules/cms/service";
import { listUserNotifications } from "@/modules/notifications/service";
import { getOwnerAccountAnalyticsOverview } from "@/modules/properties/analytics-service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  getPropertyPostingSettings,
  listManagedProperties,
  type ManagedPropertyRowDto,
} from "@/modules/properties/posting-service";
import {
  ownerEnquiryListQuerySchema,
  ownerProfileUpdateSchema,
  ownerSettingsUpdateSchema,
  type OwnerDashboardConfigPayload,
  type PublicContactPreferenceValue,
} from "@/validations/owner-dashboard";
import type { ListingStatusValue } from "@/validations/property";
import {listingAccountConflict} from "@/modules/auth/destination";

export function isOwnerAuthorizedAccount(
  actor: AuthorizationActor | null,
  accountType?: string | null
): actor is AuthorizationActor & { userId: string } {
  if (!actor || !actor.isAuthenticated || !actor.userId) return false;
  if (
    actor.roles.includes("OWNER") ||
    actor.roles.includes("ADMIN") ||
    actor.roles.includes("SUPER_ADMIN")
  ) {
    return true;
  }
  return accountType === "OWNER";
}

export function assertOwnerAccountAccess(
  actor: AuthorizationActor | null,
  accountType?: string | null
): AuthorizationActor & { userId: string } {
  assertFutureModuleAvailable(actor, "The Owner & Landlord Dashboard");
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to access the Owner Dashboard.", 401, "UNAUTHENTICATED");
  }
  if (!isOwnerAuthorizedAccount(actor, accountType)) {
    throw new AuthorizationError(
      "This section is reserved for Property Owner & Landlord accounts.",
      403,
      "FORBIDDEN"
    );
  }
  if(!actor.roles.some(r=>["ADMIN","SUPER_ADMIN","MODERATOR"].includes(r))&&listingAccountConflict(actor.roles,accountType))throw new AuthorizationError("Your listing account type requires administrator review.");
  return actor as AuthorizationActor & { userId: string };
}

function buildOwnedPropertyScope(actor: AuthorizationActor & { userId: string }): Prisma.PropertyWhereInput {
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
      { ownerId: actor.userId },
      { listedById: actor.userId },
      ...(manageableOrgIds.length > 0 ? [{ organizationId: { in: manageableOrgIds } }] : []),
    ],
  };
}

export interface OwnerDashboardOverviewDto {
  summary: {
    totalListings: number;
    activeListings: number;
    pendingModerationListings: number;
    draftListings: number;
    pausedListings: number;
    changesRequestedListings: number;
    rejectedListings: number;
    soldOrRentedListings: number;
    pendingRevisionListings: number;
    totalViews: number;
    totalUniqueViews: number;
    totalEnquiries: number;
    totalFavorites: number;
    unreadNotifications: number;
  };
  recentProperties: ManagedPropertyRowDto[];
  pendingActionProperties: Array<{
    id: string;
    slug: string;
    referenceCode: string;
    title: string;
    status: ListingStatusValue;
    moderationReason: string | null;
    hasPendingRevision: boolean;
    mediaCount: number;
    updatedAt: string;
  }>;
  recentEnquiries: OwnerEnquiryItemDto[];
  analyticsOverview: Awaited<ReturnType<typeof getOwnerAccountAnalyticsOverview>>;
  recentNotifications: Awaited<ReturnType<typeof listUserNotifications>>["items"];
  isVerificationPending: boolean;
  showOwnerAnalytics: boolean;
  cmsConfig: OwnerDashboardConfigPayload;
  cmsFaqs: Array<{ question: string; answer: string }>;
  accountSummary: {
    fullName: string;
    displayName: string | null;
    email: string;
    phone: string | null;
    preferredCity: string | null;
    ownershipType: string | null;
    publicIdentifier: string | null;
    showPublicProfile: boolean;
    publicContactPreference: PublicContactPreferenceValue;
  };
}

export async function getOwnerDashboardOverview(
  actor: AuthorizationActor | null
): Promise<OwnerDashboardOverviewDto> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect your Owner Dashboard.", 401, "UNAUTHENTICATED");
  }

  if (!isDatabaseConfigured()) {
    const cms = await getPublishedOwnerDashboardCmsConfig();
    return {
      summary: {
        totalListings: 0,
        activeListings: 0,
        pendingModerationListings: 0,
        draftListings: 0,
        pausedListings: 0,
        changesRequestedListings: 0,
        rejectedListings: 0,
        soldOrRentedListings: 0,
        pendingRevisionListings: 0,
        totalViews: 0,
        totalUniqueViews: 0,
        totalEnquiries: 0,
        totalFavorites: 0,
        unreadNotifications: 0,
      },
      recentProperties: [],
      pendingActionProperties: [],
      recentEnquiries: [],
      analyticsOverview: await getOwnerAccountAnalyticsOverview(actor, { rangeDays: 30 }),
      recentNotifications: [],
      isVerificationPending: false,
      showOwnerAnalytics: true,
      cmsConfig: cms.config,
      cmsFaqs: cms.faqs,
      accountSummary: {
        fullName: "Property Owner",
        displayName: null,
        email: "",
        phone: null,
        preferredCity: null,
        ownershipType: null,
        publicIdentifier: null,
        showPublicProfile: false,
        publicContactPreference: "ENQUIRY_AND_PHONE",
      },
    };
  }

  const user = await prisma.user.findFirst({
    where: { id: actor.userId, deletedAt: null },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      profile: { select: { accountType: true, preferredCity: true } },
      ownerProfile: {
        select: {
          preferredCity: true,
          ownershipType: true,
          displayName: true,
          publicIdentifier: true,
          publicContactPreference: true,
          showPublicProfile: true,
        },
      },
    },
  });

  if (!user) {
    throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "Account not available.", 404);
  }

  const authed = assertOwnerAccountAccess(actor, user.profile?.accountType);
  const scopeWhere = buildOwnedPropertyScope(authed);

  const [
    managedList,
    pendingActionRows,
    pendingRevisionCount,
    enquiriesPage,
    notificationsPage,
    analyticsOverview,
    postingSettings,
    cms,
  ] = await Promise.all([
    listManagedProperties(authed, { page: 1, pageSize: 6 }),
    prisma.property.findMany({
      where: {
        // Two filters both named OR would overwrite each other, and the ownership one must never be lost.
        AND: [
          scopeWhere,
          {
            OR: [
              { status: { in: ["DRAFT", "CHANGES_REQUESTED", "REJECTED"] } },
              { pendingRevisionSubmittedAt: { not: null } },
            ],
          },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        slug: true,
        referenceCode: true,
        title: true,
        status: true,
        moderationReason: true,
        pendingRevisionSubmittedAt: true,
        updatedAt: true,
        _count: { select: { media: true } },
      },
    }),
    prisma.property.count({
      where: {
        ...scopeWhere,
        pendingRevisionSubmittedAt: { not: null },
      },
    }),
    listOwnerEnquiries(authed, { page: 1, pageSize: 5 }),
    listUserNotifications(authed, { page: 1, pageSize: 5 }),
    getOwnerAccountAnalyticsOverview(authed, { rangeDays: 30 }),
    getPropertyPostingSettings(),
    getPublishedOwnerDashboardCmsConfig(),
  ]);

  const sc = managedList.statusCounts;
  const totalListings = Object.values(sc).reduce((sum, count) => sum + count, 0);
  const activeListings = sc.ACTIVE ?? 0;
  const pendingModerationListings = sc.PENDING_MODERATION ?? 0;
  const draftListings = sc.DRAFT ?? 0;
  const pausedListings = sc.PAUSED ?? 0;
  const changesRequestedListings = sc.CHANGES_REQUESTED ?? 0;
  const rejectedListings = sc.REJECTED ?? 0;
  const soldOrRentedListings = (sc.SOLD ?? 0) + (sc.RENTED ?? 0);

  return {
    summary: {
      totalListings,
      activeListings,
      pendingModerationListings,
      draftListings,
      pausedListings,
      changesRequestedListings,
      rejectedListings,
      soldOrRentedListings,
      pendingRevisionListings: pendingRevisionCount,
      totalViews: analyticsOverview.totals.viewsTotal,
      totalUniqueViews: analyticsOverview.totals.uniqueViewsTotal,
      totalEnquiries: analyticsOverview.totals.enquiryCount,
      totalFavorites: analyticsOverview.totals.favoriteCount,
      unreadNotifications: notificationsPage.unreadCount,
    },
    recentProperties: managedList.items,
    pendingActionProperties: pendingActionRows.map((row) => ({
      id: row.id,
      slug: row.slug,
      referenceCode: row.referenceCode,
      title: row.title,
      status: row.status as ListingStatusValue,
      moderationReason: row.moderationReason,
      hasPendingRevision: Boolean(row.pendingRevisionSubmittedAt),
      mediaCount: row._count.media,
      updatedAt: row.updatedAt.toISOString(),
    })),
    recentEnquiries: enquiriesPage.items,
    analyticsOverview,
    recentNotifications: notificationsPage.items,
    isVerificationPending: !actor.roles.includes("OWNER") && !actor.roles.includes("SUPER_ADMIN"),
    showOwnerAnalytics: postingSettings.showOwnerAnalytics ?? true,
    cmsConfig: cms.config,
    cmsFaqs: cms.faqs,
    accountSummary: {
      fullName: user.fullName,
      displayName: user.ownerProfile?.displayName ?? user.fullName,
      email: user.email,
      phone: user.phone,
      preferredCity: user.ownerProfile?.preferredCity ?? user.profile?.preferredCity ?? null,
      ownershipType: user.ownerProfile?.ownershipType ?? null,
      publicIdentifier: user.ownerProfile?.publicIdentifier ?? null,
      showPublicProfile: user.ownerProfile?.showPublicProfile ?? false,
      publicContactPreference:
        (user.ownerProfile?.publicContactPreference as PublicContactPreferenceValue | undefined) ??
        "ENQUIRY_AND_PHONE",
    },
  };
}

export interface OwnerPropertyDetailDto {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  description: string;
  status: ListingStatusValue;
  version: number;
  purposeCode: string;
  categoryName: string;
  propertyTypeName: string;
  city: string;
  locality: string;
  state: string;
  price: number;
  pricePerSqft: number | null;
  priceFrequency: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  carpetAreaSqft: number | null;
  plotAreaSqft: number | null;
  furnishingStatus: string | null;
  possessionStatus: string;
  isVerified: boolean;
  isFeatured: boolean;
  moderationReason: string | null;
  moderatedAt: string | null;
  submittedAt: string | null;
  publishedAt: string | null;
  pausedAt: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  pendingRevision: {
    submittedAt: string;
    note: string | null;
    candidate: Record<string, unknown>;
  } | null;
  analytics: {
    viewsTotal: number;
    uniqueViewsTotal: number;
    enquiryCount: number;
    favoriteCount: number;
    siteVisitCount: number;
  };
  media: Array<{
    id: string;
    url: string;
    altText: string | null;
    mediaType: string;
    isPrimary: boolean;
    floorPlanTitle: string | null;
    moderationStatus: string;
  }>;
  moderationHistory: Array<{
    id: string;
    action: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    actorName: string;
    createdAt: string;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    changedByName: string;
    createdAt: string;
  }>;
}

export async function getOwnerPropertyDetail(
  actor: AuthorizationActor | null,
  propertyId: string
): Promise<OwnerPropertyDetailDto> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect property details.", 401, "UNAUTHENTICATED");
  }
  const authed = assertOwnerAccountAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyNotFoundError("Database connection is required.");
  }

  const scopeWhere = actor.roles.includes("SUPER_ADMIN")
    ? { deletedAt: null }
    : buildOwnedPropertyScope(authed);

  const row = await prisma.property.findFirst({
    where: {
      id: propertyId,
      ...scopeWhere,
    },
    include: {
      location: { select: { city: true, locality: true, state: true } },
      categoryDefinition: { select: { name: true } },
      propertyTypeDefinition: { select: { name: true } },
      media: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          url: true,
          altText: true,
          mediaType: true,
          isPrimary: true,
          floorPlanTitle: true,
          moderationStatus: true,
        },
      },
      moderationHistory: {
        orderBy: [{ createdAt: "desc" }],
        take: 25,
        include: { actor: { select: { fullName: true } } },
      },
      statusHistory: {
        orderBy: [{ createdAt: "desc" }],
        take: 25,
        include: { changedBy: { select: { fullName: true } } },
      },
      _count: {
        select: { enquiries: true, savedBy: true, siteVisits: true },
      },
    },
  });

  if (!row) {
    throw new PropertyNotFoundError("Property listing was not found or access is restricted.");
  }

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
    pricePerSqft: row.pricePerSqft ? Number(row.pricePerSqft.toString()) : null,
    priceFrequency: row.priceFrequency,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    carpetAreaSqft: row.carpetAreaSqft ? Number(row.carpetAreaSqft.toString()) : null,
    plotAreaSqft: row.plotAreaSqft ? Number(row.plotAreaSqft.toString()) : null,
    furnishingStatus: row.furnishingStatus,
    possessionStatus: row.possessionStatus,
    isVerified: row.isVerified,
    isFeatured: row.isFeatured,
    moderationReason: row.moderationReason,
    moderatedAt: row.moderatedAt?.toISOString() ?? null,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    pausedAt: row.pausedAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pendingRevision:
      row.pendingRevision &&
        row.pendingRevisionSubmittedAt &&
        typeof row.pendingRevision === "object" &&
        !Array.isArray(row.pendingRevision)
        ? {
          submittedAt: row.pendingRevisionSubmittedAt.toISOString(),
          note: row.pendingRevisionNote ?? null,
          candidate: row.pendingRevision as Record<string, unknown>,
        }
        : null,
    analytics: {
      viewsTotal: row.viewsTotal,
      uniqueViewsTotal: row.uniqueViewsTotal,
      enquiryCount: row._count.enquiries,
      favoriteCount: row._count.savedBy,
      siteVisitCount: row._count.siteVisits,
    },
    media: row.media,
    moderationHistory: row.moderationHistory.map((item) => ({
      id: item.id,
      action: item.action,
      fromStatus: item.fromStatus,
      toStatus: item.toStatus,
      reason: item.reason,
      actorName:
        item.actorId === actor.userId
          ? "You"
          : item.actor?.fullName
            ? "Property25 review team"
            : "System",
      createdAt: item.createdAt.toISOString(),
    })),
    statusHistory: row.statusHistory.map((item) => ({
      id: item.id,
      fromStatus: item.fromStatus,
      toStatus: item.toStatus,
      reason: item.reason,
      changedByName:
        item.changedById === actor.userId
          ? "You"
          : item.changedBy?.fullName
            ? "Property25 review team"
            : "System",
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

export interface OwnerEnquiryItemDto {
  id: string;
  propertyId: string | null;
  propertyTitle: string | null;
  propertySlug: string | null;
  propertyReferenceCode: string | null;
  senderDisplayName: string;
  senderContactSummary: string | null;
  message: string;
  intent: string;
  status: string;
  source: string | null;
  respondedAt: string | null;
  createdAt: string;
}

export async function listOwnerEnquiries(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
): Promise<{
  items: OwnerEnquiryItemDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect enquiries.", 401, "UNAUTHENTICATED");
  }
  const authed = assertOwnerAccountAccess(actor);
  const query = ownerEnquiryListQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: query.page, pageSize: query.pageSize, totalPages: 0 };
  }

  const propertyScope = buildOwnedPropertyScope(authed);

  const where: Prisma.EnquiryWhereInput = {
    OR: [
      { recipientUserId: authed.userId },
      { property: propertyScope },
    ],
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
        property: {
          select: { id: true, title: true, slug: true, referenceCode: true },
        },
        sender: {
          select: { fullName: true, email: true, phone: true },
        },
      },
    }),
    prisma.enquiry.count({ where }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      propertyId: row.property?.id ?? row.propertyId ?? null,
      propertyTitle: row.property?.title ?? null,
      propertySlug: row.property?.slug ?? null,
      propertyReferenceCode: row.property?.referenceCode ?? null,
      senderDisplayName:
        row.sender?.fullName ?? row.guestName ?? "Interested Home Seeker",
      senderContactSummary:
        row.guestPhone ?? row.sender?.phone ?? row.guestEmail ?? row.sender?.email ?? null,
      message: row.message ?? "",
      intent: row.intent,
      status: row.status,
      source: row.source,
      respondedAt: row.respondedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function getOwnerEnquiryDetail(
  actor: AuthorizationActor | null,
  enquiryId: string
): Promise<OwnerEnquiryItemDto> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect enquiry details.", 401, "UNAUTHENTICATED");
  }
  const authed = assertOwnerAccountAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyNotFoundError("Database connection is required.");
  }

  const row = await prisma.enquiry.findFirst({
    where: {
      id: enquiryId,
      OR: [
        { recipientUserId: authed.userId },
        { property: buildOwnedPropertyScope(authed) },
      ],
    },
    include: {
      property: {
        select: { id: true, title: true, slug: true, referenceCode: true },
      },
      sender: {
        select: { fullName: true, email: true, phone: true },
      },
    },
  });

  if (!row) {
    throw new PropertyNotFoundError("Enquiry record was not found or access is restricted.");
  }

  return {
    id: row.id,
    propertyId: row.property?.id ?? row.propertyId ?? null,
    propertyTitle: row.property?.title ?? null,
    propertySlug: row.property?.slug ?? null,
    propertyReferenceCode: row.property?.referenceCode ?? null,
    senderDisplayName:
      row.sender?.fullName ?? row.guestName ?? "Interested Home Seeker",
    senderContactSummary:
      row.guestPhone ?? row.sender?.phone ?? row.guestEmail ?? row.sender?.email ?? null,
    message: row.message ?? "",
    intent: row.intent,
    status: row.status,
    source: row.source,
    respondedAt: row.respondedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getOwnerProfileAndSettings(actor: AuthorizationActor | null) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect your owner profile.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const user = await prisma.user.findFirst({
    where: { id: actor.userId, deletedAt: null },
    select: {
      id: true,
      email: true,
      phone: true,
      fullName: true,
      status: true,
      emailVerifiedAt: true,
      phoneVerifiedAt: true,
      roles: true,
      profile: true,
      ownerProfile: true,
      notificationPreferences: true,
      businessVerification: {
        select: { type: true, status: true, submittedAt: true, reviewedAt: true, decisionReason: true },
      },
    },
  });

  if (!user) {
    throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "Account not found.", 404);
  }

  assertOwnerAccountAccess(actor, user.profile?.accountType);

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    phone: user.phone,
    phoneVerifiedAt: user.phoneVerifiedAt?.toISOString() ?? null,
    status: user.status,
    roles: user.roles,
    accountType: user.profile?.accountType ?? "OWNER",
    preferredCity: user.ownerProfile?.preferredCity ?? user.profile?.preferredCity ?? null,
    ownershipType: user.ownerProfile?.ownershipType ?? null,
    displayName: user.ownerProfile?.displayName ?? user.fullName,
    bio: user.ownerProfile?.bio ?? null,
    publicIdentifier: user.ownerProfile?.publicIdentifier ?? null,
    publicContactPreference:
      (user.ownerProfile?.publicContactPreference as PublicContactPreferenceValue | undefined) ??
      "ENQUIRY_AND_PHONE",
    showPublicProfile: user.ownerProfile?.showPublicProfile ?? false,
    notificationPreferences: user.notificationPreferences ?? {
      emailEnquiries: true,
      emailSavedSearches: true,
      productUpdates: false,
      securityAlerts: true,
    },
    verification: user.businessVerification,
  };
}

export async function updateOwnerPublicAndAccountProfile(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to update your owner profile.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const input = ownerProfileUpdateSchema.parse(rawInput);

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findFirst({
        where: { id: actor.userId!, deletedAt: null },
        select: {
          id: true,
          fullName: true,
          phone: true,
          phoneVerifiedAt: true,
          profile: { select: { accountType: true, preferredCity: true } },
          ownerProfile: true,
        },
      });
      if (!existing) {
        throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "Account not found.", 404);
      }

      assertOwnerAccountAccess(actor, existing.profile?.accountType);

      const normalizedPhone = input.phone ? normalizePhoneNumber(input.phone) : null;
      const phoneChanged = normalizedPhone !== existing.phone;

      await tx.user.update({
        where: { id: existing.id },
        data: {
          fullName: input.fullName,
          phone: normalizedPhone,
          ...(phoneChanged ? { phoneVerifiedAt: null } : {}),
        },
      });

      const resolvedCity = input.preferredCity ?? input.city ?? existing.profile?.preferredCity ?? null;
      await tx.userProfile.upsert({
        where: { userId: existing.id },
        create: {
          userId: existing.id,
          accountType: existing.profile?.accountType ?? "OWNER",
          preferredCity: resolvedCity,
        },
        update: {
          preferredCity: resolvedCity,
        },
      });

      await tx.ownerProfile.upsert({
        where: { userId: existing.id },
        create: {
          userId: existing.id,
          preferredCity: resolvedCity,
          ownershipType: input.ownershipType ?? null,
          displayName: input.displayName ?? input.fullName,
          bio: input.bio ?? null,
          publicIdentifier: input.publicIdentifier ?? null,
          publicContactPreference: input.publicContactPreference,
          showPublicProfile: input.showPublicProfile,
        },
        update: {
          preferredCity: resolvedCity,
          ownershipType: input.ownershipType ?? null,
          displayName: input.displayName ?? input.fullName,
          bio: input.bio ?? null,
          publicIdentifier: input.publicIdentifier ?? null,
          publicContactPreference: input.publicContactPreference,
          showPublicProfile: input.showPublicProfile,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: existing.id,
          action: "owner.profile.update",
          entityType: "OwnerProfile",
          entityId: existing.id,
          previousState: {
            fullName: existing.fullName,
            phoneChanged,
            showPublicProfile: existing.ownerProfile?.showPublicProfile ?? false,
          },
          nextState: {
            fullName: input.fullName,
            publicIdentifier: input.publicIdentifier ?? null,
            publicContactPreference: input.publicContactPreference,
            showPublicProfile: input.showPublicProfile,
            phoneReVerificationRequired: phoneChanged && Boolean(normalizedPhone),
          },
        },
      });

      return {
        updated: true,
        phoneReVerificationRequired: phoneChanged && Boolean(normalizedPhone),
      };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PropertyConflictError(
        "That public profile handle or phone number is already registered to another account."
      );
    }
    throw error;
  }
}

export async function updateOwnerPreferencesAndSettings(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to update settings.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const input = ownerSettingsUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findFirst({
      where: { id: actor.userId!, deletedAt: null },
      select: { id: true, profile: { select: { accountType: true } } },
    });
    if (!existing) {
      throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "Account not found.", 404);
    }
    assertOwnerAccountAccess(actor, existing.profile?.accountType);

    await tx.userNotificationPreference.upsert({
      where: { userId: existing.id },
      create: {
        userId: existing.id,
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

    await tx.ownerProfile.upsert({
      where: { userId: existing.id },
      create: {
        userId: existing.id,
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
        actorId: existing.id,
        action: "owner.settings.update",
        entityType: "OwnerProfile",
        entityId: existing.id,
        nextState: input,
      },
    });

    return { updated: true };
  });
}

export interface PublicOwnerProfileDto {
  publicIdentifier: string;
  displayName: string;
  preferredCity: string | null;
  ownershipType: string | null;
  bio: string | null;
  isVerifiedOwner: boolean;
  publicContactPreference: PublicContactPreferenceValue;
  memberSince: string;
  activeListingsCount: number;
  listings: Array<{
    id: string;
    slug: string;
    title: string;
    price: number;
    priceFrequency: string | null;
    city: string;
    locality: string;
    categoryName: string;
    propertyTypeName: string;
    coverImageUrl: string | null;
    isVerified: boolean;
  }>;
}

export async function getPublicOwnerAdvertiserProfile(
  publicIdentifier: string
): Promise<PublicOwnerProfileDto | null> {
  if (!isDatabaseConfigured() || !publicIdentifier.trim()) return null;

  const ownerProfile = await prisma.ownerProfile.findFirst({
    where: {
      publicIdentifier: publicIdentifier.trim().toLowerCase(),
      showPublicProfile: true,
      user: {
        status: "ACTIVE",
        deletedAt: null,
      },
    },
    select: {
      publicIdentifier: true,
      displayName: true,
      preferredCity: true,
      ownershipType: true,
      bio: true,
      publicContactPreference: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          fullName: true,
          roles: true,
        },
      },
    },
  });

  if (!ownerProfile || !ownerProfile.publicIdentifier) {
    return null;
  }

  const activeProperties = await prisma.property.findMany({
    where: {
      ownerId: ownerProfile.user.id,
      status: "ACTIVE" as ListingStatus,
      deletedAt: null,
    },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 12,
    select: {
      id: true,
      slug: true,
      title: true,
      price: true,
      priceFrequency: true,
      isVerified: true,
      location: { select: { city: true, locality: true } },
      categoryDefinition: { select: { name: true } },
      propertyTypeDefinition: { select: { name: true } },
      category: true,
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
    publicIdentifier: ownerProfile.publicIdentifier,
    displayName: ownerProfile.displayName?.trim() || ownerProfile.user.fullName,
    preferredCity: ownerProfile.preferredCity,
    ownershipType: ownerProfile.ownershipType,
    bio: ownerProfile.bio,
    // Phase 26 Integrity: Never claim a Property Owner is legally verified solely from having the OWNER role.
    isVerifiedOwner: false,
    publicContactPreference:
      (ownerProfile.publicContactPreference as PublicContactPreferenceValue | undefined) ??
      "ENQUIRY_AND_PHONE",
    memberSince: ownerProfile.createdAt.toISOString(),
    activeListingsCount: activeProperties.length,
    listings: activeProperties.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      price: Number(item.price.toString()),
      priceFrequency: item.priceFrequency,
      city: item.location.city,
      locality: item.location.locality,
      categoryName: item.categoryDefinition?.name ?? item.category,
      propertyTypeName: item.propertyTypeDefinition?.name ?? item.propertyType,
      coverImageUrl: item.media[0]?.url ?? null,
      isVerified: item.isVerified,
    })),
  };
}

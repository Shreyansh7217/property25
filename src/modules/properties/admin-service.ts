import type { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  invalidatePublicMarketplaceCache,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import {
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import { createUserNotification } from "@/modules/notifications/service";
import {
  ALLOWED_PROPERTY_TRANSITIONS,
  adminPropertyListQuerySchema,
  adminPropertyStatusUpdateSchema,
  type ListingStatusValue,
} from "@/validations/property-admin";
import type { DatabaseConnectionStatus } from "@/types";

export interface AdminPropertyRowDto {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  status: ListingStatusValue;
  transactionType: string;
  category: string;
  propertyType: string;
  price: number;
  city: string;
  locality: string;
  state: string;
  ownerName: string;
  ownerRoles?: string[];
  organizationName: string | null;
  projectName?: string | null;
  bedrooms?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  mediaCount: number;
  primaryImageUrl?: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPropertyListResult {
  items: AdminPropertyRowDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  statusCounts: Record<string, number>;
  featuredCount?: number;
  dbStatus: DatabaseConnectionStatus;
}

function requirePropertyAdmin(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor || !actor.isAuthenticated) {
    throw new AuthorizationError(
      "Authentication is required to access property administration.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertPermission(actor, "property:moderate");
  return actor;
}

export async function listAdminProperties(
  actor: AuthorizationActor | null,
  rawQuery: unknown
): Promise<AdminPropertyListResult> {
  requirePropertyAdmin(actor);
  const query = adminPropertyListQuerySchema.parse(rawQuery);

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: 0,
      statusCounts: {},
      dbStatus: "unconfigured",
    };
  }

  const where: Prisma.PropertyWhereInput = {
    deletedAt: null,
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.category !== "ALL" ? { category: query.category } : {}),
    ...(query.transactionType !== "ALL"
      ? { transactionType: query.transactionType }
      : {}),
    ...(query.verifiedOnly === "true"
      ? { isVerified: true }
      : query.verifiedOnly === "false"
        ? { isVerified: false }
        : {}),
    ...(query.featuredOnly === "true"
      ? { isFeatured: true }
      : query.featuredOnly === "false"
        ? { isFeatured: false }
        : {}),
    ...(query.city
      ? { location: { city: { contains: query.city, mode: "insensitive" } } }
      : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { referenceCode: { contains: query.q, mode: "insensitive" } },
            { location: { city: { contains: query.q, mode: "insensitive" } } },
            { location: { locality: { contains: query.q, mode: "insensitive" } } },
            { owner: { fullName: { contains: query.q, mode: "insensitive" } } },
            { project: { name: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
    query.sort === "price_desc"
      ? [{ price: "desc" }, { id: "asc" }]
      : query.sort === "price_asc"
        ? [{ price: "asc" }, { id: "asc" }]
        : query.sort === "created_desc"
          ? [{ createdAt: "desc" }, { id: "asc" }]
          : query.sort === "status_asc"
            ? [{ status: "asc" }, { updatedAt: "desc" }, { id: "asc" }]
            : [{ updatedAt: "desc" }, { id: "asc" }];

  try {
    const skip = (query.page - 1) * query.pageSize;
    const [totalCount, rows, grouped, featuredCount] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        orderBy,
        skip,
        take: query.pageSize,
        select: {
          id: true,
          slug: true,
          referenceCode: true,
          title: true,
          status: true,
          transactionType: true,
          category: true,
          propertyType: true,
          price: true,
          bedrooms: true,
          carpetAreaSqft: true,
          builtUpAreaSqft: true,
          plotAreaSqft: true,
          isVerified: true,
          isFeatured: true,
          publishedAt: true,
          createdAt: true,
          updatedAt: true,
          location: { select: { city: true, locality: true, state: true } },
          owner: {
            select: {
              fullName: true,
              roleAssignments: {
                where: { status: "ACTIVE" },
                select: { role: true },
              },
            },
          },
          organization: { select: { name: true } },
          project: { select: { name: true } },
          media: {
            take: 1,
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            select: { url: true },
          },
          _count: { select: { media: true } },
        },
      }),
      prisma.property.groupBy({
        by: ["status"],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      prisma.property.count({
        where: { deletedAt: null, isFeatured: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const g of grouped) {
      statusCounts[g.status] = g._count._all;
    }

    return {
      items: rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        referenceCode: r.referenceCode,
        title: r.title,
        status: r.status as ListingStatusValue,
        transactionType: r.transactionType,
        category: r.category,
        propertyType: r.propertyType,
        price: Number(r.price),
        bedrooms: r.bedrooms,
        carpetAreaSqft: r.carpetAreaSqft,
        builtUpAreaSqft: r.builtUpAreaSqft,
        plotAreaSqft: r.plotAreaSqft,
        city: r.location.city,
        locality: r.location.locality,
        state: r.location.state,
        ownerName: r.owner.fullName,
        ownerRoles: r.owner.roleAssignments.map((a: { role: string }) => a.role),
        organizationName: r.organization?.name ?? null,
        projectName: r.project?.name ?? null,
        mediaCount: r._count.media,
        primaryImageUrl: r.media?.[0]?.url ?? null,
        isVerified: r.isVerified,
        isFeatured: r.isFeatured,
        publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      totalCount,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(totalCount / query.pageSize),
      statusCounts,
      featuredCount,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: 0,
      statusCounts: {},
      dbStatus: "unreachable",
    };
  }
}

export async function getAdminPropertyDetail(
  actor: AuthorizationActor | null,
  propertyId: string
) {
  requirePropertyAdmin(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database is required to inspect property records.");
  }

  const row = await prisma.property.findFirst({
    where: { id: propertyId, deletedAt: null },
    select: {
      id: true,
      slug: true,
      referenceCode: true,
      title: true,
      description: true,
      status: true,
      transactionType: true,
      category: true,
      propertyType: true,
      price: true,
      pricePerSqft: true,
      bedrooms: true,
      bathrooms: true,
      carpetAreaSqft: true,
      plotAreaSqft: true,
      furnishingStatus: true,
      possessionStatus: true,
      reraRegistrationNo: true,
      isVerified: true,
      isFeatured: true,
      publishedAt: true,
      createdAt: true,
      updatedAt: true,
      location: { select: { city: true, locality: true, subLocality: true, state: true, pincode: true } },
      owner: { select: { id: true, fullName: true, roles: true, status: true } },
      organization: { select: { id: true, name: true, type: true, status: true } },
      media: {
        select: { id: true, url: true, altText: true, mediaType: true, isPrimary: true },
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      amenities: { select: { code: true, name: true } },
    },
  });

  if (!row) {
    throw new PropertyNotFoundError("Property listing was not found.");
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: "Property", entityId: row.id },
    orderBy: [{ createdAt: "desc" }],
    take: 15,
    include: {
      actor: { select: { fullName: true, email: true } },
    },
  });

  return {
    property: {
      ...row,
      price: Number(row.price),
      pricePerSqft: row.pricePerSqft ? Number(row.pricePerSqft) : null,
      carpetAreaSqft: row.carpetAreaSqft ? Number(row.carpetAreaSqft) : null,
      plotAreaSqft: row.plotAreaSqft ? Number(row.plotAreaSqft) : null,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    },
    allowedTransitions: ALLOWED_PROPERTY_TRANSITIONS[row.status as ListingStatusValue] ?? [],
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      action: a.action,
      actorName: a.actor?.fullName ?? a.actor?.email ?? "System",
      previousState: a.previousState,
      nextState: a.nextState,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function transitionAdminPropertyStatus(
  actor: AuthorizationActor | null,
  propertyId: string,
  rawInput: unknown
) {
  const admin = requirePropertyAdmin(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database is required to update property status.");
  }

  const input = adminPropertyStatusUpdateSchema.parse(rawInput);

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.property.findFirst({
      where: { id: propertyId, deletedAt: null },
    });

    if (!existing) {
      throw new PropertyNotFoundError("Property listing was not found.");
    }

    const currentStatus = existing.status as ListingStatusValue;
    const isSameStatus = currentStatus === input.nextStatus;
    const isAllowed =
      isSameStatus ||
      ALLOWED_PROPERTY_TRANSITIONS[currentStatus]?.includes(input.nextStatus);

    if (!isAllowed) {
      throw new PropertyValidationError(
        `Status transition from "${currentStatus}" to "${input.nextStatus}" is not allowed.`
      );
    }

    if (
      (input.nextStatus === "REJECTED" ||
        input.nextStatus === "CHANGES_REQUESTED" ||
        input.nextStatus === "ARCHIVED") &&
      !isSameStatus &&
      (!input.reason || input.reason.trim().length < 5)
    ) {
      throw new PropertyValidationError(
        `Please provide a clear moderation reason (at least 5 characters) when setting status to ${input.nextStatus}.`
      );
    }

    if (["ACTIVE","PENDING_MODERATION"].includes(input.nextStatus)) await (await import("@/modules/listing-payments/owner-entitlement")).assertPropertyListingSlotForModeration(existing.ownerId, existing.id);

    const updated = await tx.property.update({
      where: { id: existing.id },
      data: {
        status: input.nextStatus,
        moderatedAt: new Date(),
        ...(input.nextStatus === "ACTIVE" ? await (await import("@/modules/listing-payments/periods")).activateListingPeriod(existing.id) : {}),
        ...(input.reason ? { moderationReason: input.reason } : {}),
        ...(input.nextStatus === "ACTIVE" && !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),
        ...(input.nextStatus === "ACTIVE" ? { pausedAt: null } : {}),
        ...(input.nextStatus === "PAUSED" ? { pausedAt: new Date() } : {}),
        ...(input.isVerified !== undefined ? { isVerified: input.isVerified } : {}),
        ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
      },
      select: {
        id: true,
        status: true,
        isVerified: true,
        isFeatured: true,
        publishedAt: true,
      },
    });

    if (!isSameStatus) {
      await tx.propertyModerationHistory.create({
        data: {
          propertyId: existing.id,
          actorId: admin.userId,
          action:
            input.nextStatus === "ACTIVE"
              ? "APPROVED"
              : input.nextStatus === "CHANGES_REQUESTED"
                ? "CHANGES_REQUESTED"
                : input.nextStatus === "REJECTED"
                  ? "REJECTED"
                  : input.nextStatus === "PAUSED"
                    ? "SUSPENDED"
                    : "STATUS_CHANGED",
          fromStatus: currentStatus,
          toStatus: input.nextStatus,
          reason: input.reason || null,
        },
      });

      await tx.propertyStatusHistory.create({
        data: {
          propertyId: existing.id,
          changedById: admin.userId,
          fromStatus: currentStatus,
          toStatus: input.nextStatus,
          reason: input.reason || null,
        },
      });

      const statusMessages: Partial<Record<ListingStatusValue, { title: string; body: string }>> = {
        ACTIVE: {
          title: "Property Approved and Published Live",
          body: `Your listing "${existing.title}" (${existing.referenceCode}) is now approved and visible on property25.`,
        },
        CHANGES_REQUESTED: {
          title: "Changes Requested on Your Listing",
          body: `Moderation requested updates for "${existing.title}": ${input.reason || "Please review listing details."}`,
        },
        REJECTED: {
          title: "Listing Not Approved by Moderation",
          body: `Listing "${existing.title}" was declined: ${input.reason || "See moderation notes for details."}`,
        },
        PAUSED: {
          title: "Listing Paused by Moderation",
          body: `Your listing "${existing.title}" was paused: ${input.reason || "Review listing compliance details."}`,
        },
        ARCHIVED: {
          title: "Listing Archived by Moderation",
          body: `Your listing "${existing.title}" has been archived${input.reason ? `: ${input.reason}` : "."}`,
        },
      };
      const notificationCopy = statusMessages[input.nextStatus as ListingStatusValue];
      if (notificationCopy) {
        await createUserNotification({
          userId: existing.ownerId,
          type: "LISTING_MODERATION",
          title: notificationCopy.title,
          body: notificationCopy.body,
          actionUrl: `/dashboard/owner/properties/${existing.id}`,
          metadata: {
            propertyId: existing.id,
            referenceCode: existing.referenceCode,
            fromStatus: currentStatus,
            toStatus: input.nextStatus,
            reason: input.reason || null,
          },
          tx,
        });
      }
    }

    await (await import("@/modules/listing-payments/owner-entitlement")).releaseOwnerEntitlement(existing.id,input.nextStatus,Number(updated.version ?? existing.version));
    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: isSameStatus
          ? "admin.property.flags_update"
          : "admin.property.status_transition",
        entityType: "Property",
        entityId: existing.id,
        previousState: {
          status: existing.status,
          isVerified: existing.isVerified,
          isFeatured: existing.isFeatured,
        },
        nextState: {
          status: updated.status,
          isVerified: updated.isVerified,
          isFeatured: updated.isFeatured,
          reason: input.reason || null,
        },
      },
    });

    return updated;
  });

  invalidatePublicMarketplaceCache({
    tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES],
  });

  return result;
}

import type { Prisma } from "@/lib/db/types";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { createUserNotification } from "@/modules/notifications/service";
import {
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  ownerAdminFilterSchema,
  ownerAdminStatusUpdateSchema,
} from "@/validations/owner-dashboard";

export interface AdminOwnerRowDto {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | null;
  preferredCity: string | null;
  ownershipType: string | null;
  displayName: string | null;
  publicIdentifier: string | null;
  showPublicProfile: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  listingCounts: {
    total: number;
    published: number;
    pending: number;
    drafts: number;
    paused: number;
  };
}

function requireOwnerAdminAccess(
  actor: AuthorizationActor | null,
  permission: "admin:view_users" | "admin:suspend_users" = "admin:view_users"
): AuthorizationActor & { userId: string } {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, permission);
  return actor as AuthorizationActor & { userId: string };
}

export async function listAdminOwners(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  requireOwnerAdminAccess(actor, "admin:view_users");
  const query = ownerAdminFilterSchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [] as AdminOwnerRowDto[], totalCount: 0, page: query.page, pageSize: query.pageSize, totalPages: 0 };
  }

  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    OR: [
      { profile: { accountType: "OWNER" } },
      { roles: { has: "OWNER" } },
      { ownerProfile: { isNot: null } },
    ],
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.q
      ? {
          AND: [
            {
              OR: [
                { fullName: { contains: query.q, mode: "insensitive" } },
                { email: { contains: query.q, mode: "insensitive" } },
                { phone: { contains: query.q, mode: "insensitive" } },
                { id: { contains: query.q, mode: "insensitive" } },
                { ownerProfile: { publicIdentifier: { contains: query.q, mode: "insensitive" } } },
              ],
            },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [users, totalCount] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        lastLoginAt: true,
        profile: { select: { preferredCity: true } },
        ownerProfile: {
          select: {
            preferredCity: true,
            ownershipType: true,
            displayName: true,
            publicIdentifier: true,
            showPublicProfile: true,
          },
        },
        ownedProperties: {
          where: { deletedAt: null },
          select: { status: true },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const items: AdminOwnerRowDto[] = users.map((u) => {
    const counts = { total: 0, published: 0, pending: 0, drafts: 0, paused: 0 };
    for (const p of u.ownedProperties) {
      counts.total += 1;
      if (p.status === "ACTIVE") counts.published += 1;
      else if (p.status === "PENDING_MODERATION") counts.pending += 1;
      else if (p.status === "DRAFT") counts.drafts += 1;
      else if (p.status === "PAUSED") counts.paused += 1;
    }

    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      status: u.status,
      emailVerifiedAt: u.emailVerifiedAt?.toISOString() ?? null,
      preferredCity: u.ownerProfile?.preferredCity ?? u.profile?.preferredCity ?? null,
      ownershipType: u.ownerProfile?.ownershipType ?? null,
      displayName: u.ownerProfile?.displayName ?? null,
      publicIdentifier: u.ownerProfile?.publicIdentifier ?? null,
      showPublicProfile: u.ownerProfile?.showPublicProfile ?? false,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
      listingCounts: counts,
    };
  });

  return {
    items,
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function updateAdminOwnerAccountStatus(
  actor: AuthorizationActor | null,
  ownerId: string,
  rawInput: unknown
) {
  const admin = requireOwnerAdminAccess(actor, "admin:suspend_users");
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const input = ownerAdminStatusUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const target = await tx.user.findFirst({
      where: {
        id: ownerId,
        deletedAt: null,
        OR: [
          { profile: { accountType: "OWNER" } },
          { roles: { has: "OWNER" } },
          { ownerProfile: { isNot: null } },
        ],
      },
      select: { id: true, status: true, fullName: true, roles: true },
    });

    if (!target) {
      throw new PropertyNotFoundError("Owner account was not found.");
    }
    if (target.id === admin.userId || target.roles.includes("SUPER_ADMIN")) {
      throw new AuthorizationError("Cannot suspend this privileged account from Owner Operations.", 403, "FORBIDDEN");
    }

    const nextStatus = input.action === "SUSPEND" ? "SUSPENDED" : "ACTIVE";
    await tx.user.update({
      where: { id: target.id },
      data: {
        status: nextStatus,
      },
    });

    if (
      nextStatus === "SUSPENDED" &&
      tx.authenticationSession &&
      typeof tx.authenticationSession.updateMany === "function"
    ) {
      await tx.authenticationSession.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    let pausedListingsCount = 0;
    if (nextStatus === "SUSPENDED" && input.pauseActiveListings) {
      const paused = await tx.property.updateMany({
        where: { ownerId: target.id, status: "ACTIVE", deletedAt: null },
        data: {
          status: "PAUSED",
          pausedAt: new Date(),
          moderationReason: `Listing paused following account review: ${input.reason}`,
        },
      });
      pausedListingsCount = paused.count;
    }

    await createUserNotification({
      userId: target.id,
      type: "SYSTEM_ANNOUNCEMENT",
      title:
        nextStatus === "SUSPENDED"
          ? "Owner Account Status Suspended"
          : "Owner Account Reactivated",
      body:
        nextStatus === "SUSPENDED"
          ? `Your property25 owner account has been suspended (${input.reason}).${pausedListingsCount > 0 ? ` ${pausedListingsCount} active listing(s) were paused.` : ""}`
          : `Your property25 owner account has been reactivated (${input.reason}).`,
      actionUrl: "/dashboard/owner",
      metadata: {
        action: input.action,
        reason: input.reason,
        pausedListingsCount,
      },
      tx,
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action:
          nextStatus === "SUSPENDED" ? "admin.owner.suspend" : "admin.owner.reactivate",
        entityType: "User",
        entityId: target.id,
        previousState: { status: target.status },
        nextState: { status: nextStatus, reason: input.reason, pausedListingsCount },
      },
    });

    return {
      ownerId: target.id,
      previousStatus: target.status,
      nextStatus,
      pausedListingsCount,
    };
  });
}

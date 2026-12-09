import { cache } from "react";
import {
  hasAnyRole,
  hasPermission,
  type AuthorizationActor,
  type PermissionCode,
} from "./rbac";
import type { PlatformRoleType } from "@/types";
import { prisma } from "@/lib/db/client";
import { readAuthCookie } from "@/lib/auth/cookie";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import { isAdminConsoleRoleList, isPublicLaunchMode } from "@/lib/config/launch-mode";

export type { AuthorizationActor, PermissionCode };

export class AuthorizationError extends Error {
  public readonly statusCode: 401 | 403;
  public readonly code: "UNAUTHENTICATED" | "FORBIDDEN";

  constructor(
    message: string,
    statusCode: 401 | 403 = 403,
    code: "UNAUTHENTICATED" | "FORBIDDEN" = "FORBIDDEN"
  ) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const GUEST_ACTOR: AuthorizationActor = {
  userId: null,
  roles: ["GUEST"],
  organizations: [],
  isAuthenticated: false,
  activeRole: null,
};

/**
 * Retrieves the current server-side actor.
 *
 * Resolves a persistent opaque database session. The cookie only carries a
 * random token; the database stores its keyed digest and rechecks account and
 * role status on every protected server request.
 */
async function resolveCurrentActorUncached(): Promise<AuthorizationActor> {
  let token: string | null = null;
  try { token = await readAuthCookie(); } catch { return GUEST_ACTOR; }
  if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) return GUEST_ACTOR;

  try {
    const tokenHash = hashOpaqueToken(token);
    const session = await prisma.authenticationSession.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { is: { status: "ACTIVE", emailVerifiedAt: { not: null }, deletedAt: null } },
      },
      include: {
        user: {
          select: {
            id: true,
            roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
            memberships: { where: { status: "ACTIVE", organization: { status: "VERIFIED", deletedAt: null } }, select: { organizationId: true, role: true } },
          },
        },
      },
    });
    if (!session) return GUEST_ACTOR;
    const roles = session.user.roleAssignments
      .map((assignment) => assignment.role)
      .filter((role): role is Exclude<PlatformRoleType, "GUEST"> => role !== "GUEST");
    if (!roles.length) return GUEST_ACTOR;
    if (isPublicLaunchMode() && !isAdminConsoleRoleList(roles)) {
      return GUEST_ACTOR;
    }
    const activeRole = roles.includes("SUPER_ADMIN") ? "SUPER_ADMIN" : roles.includes("ADMIN") ? "ADMIN" : roles.find((role) => role === session.activeRole) ?? (roles.includes("BROKER") ? "BROKER" : roles.includes("OWNER") ? "OWNER" : roles[0]!);
    if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
      await prisma.authenticationSession.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { lastSeenAt: new Date() },
      });
    }
    return {
      userId: session.user.id,
      roles,
      organizations: session.user.memberships.map((membership) => ({
        organizationId: membership.organizationId,
        role: membership.role,
        isActive: true,
      })),
      isAuthenticated: true,
      activeRole,
    };
  } catch {
    return GUEST_ACTOR;
  }
}

const perRequestCachedActor =
  typeof cache === "function" && process.env.NODE_ENV !== "test" && !process.env.VITEST
    ? cache(resolveCurrentActorUncached)
    : resolveCurrentActorUncached;

export async function getCurrentActor(): Promise<AuthorizationActor> {
  return perRequestCachedActor();
}

export const getCachedCurrentActor = getCurrentActor;

/**
 * Server-side authorization guard requiring at least one specified platform role.
 * Throws AuthorizationError if the actor is unauthenticated or lacks the role.
 */
export function assertRole(
  actor: AuthorizationActor,
  allowedRoles: readonly PlatformRoleType[]
): void {
  if (!actor.isAuthenticated && !allowedRoles.includes("GUEST")) {
    throw new AuthorizationError(
      "Authentication is required to access this resource.",
      401,
      "UNAUTHENTICATED"
    );
  }

  if (!hasAnyRole(actor, allowedRoles)) {
    throw new AuthorizationError(
      `Insufficient role privileges. Required one of: ${allowedRoles.join(", ")}.`,
      403,
      "FORBIDDEN"
    );
  }
}

/**
 * Server-side authorization guard requiring a specific permission code.
 */
export function assertPermission(
  actor: AuthorizationActor,
  permission: PermissionCode,
  targetOrganizationId?: string
): void {
  if (!actor.isAuthenticated && permission !== "property:read_public" && permission !== "enquiry:create") {
    throw new AuthorizationError(
      "Authentication is required to perform this operation.",
      401,
      "UNAUTHENTICATED"
    );
  }

  if (!hasPermission(actor, permission, targetOrganizationId)) {
    throw new AuthorizationError(
      `Missing required permission: ${permission}.`,
      403,
      "FORBIDDEN"
    );
  }
}

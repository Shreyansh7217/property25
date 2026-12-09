import {
  assertPermission,
  assertRole,
  getCurrentActor,
} from "@/lib/auth/session";
import type { AuthorizationActor, PermissionCode } from "@/lib/auth/rbac";
import type { PlatformRoleType } from "@/types";

/**
 * Enforces a server-side role check for protected layouts, route handlers, or server actions.
 */
export async function requireServerRole(
  allowedRoles: readonly PlatformRoleType[]
): Promise<AuthorizationActor> {
  const actor = await getCurrentActor();
  assertRole(actor, allowedRoles);
  return actor;
}

/**
 * Enforces a server-side permission check (optionally scoped to an organization).
 */
export async function requireServerPermission(
  permission: PermissionCode,
  organizationId?: string
): Promise<AuthorizationActor> {
  const actor = await getCurrentActor();
  assertPermission(actor, permission, organizationId);
  return actor;
}


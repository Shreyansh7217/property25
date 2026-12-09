import { hasPermission, type AuthorizationActor } from "@/lib/auth/rbac";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import type { PlatformRoleType } from "@/types";

const ADMIN_CONSOLE_ROLES: readonly PlatformRoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
  "SUPPORT_STAFF",
] as const;

/**
 * Returns true when property25 is running in Two-Surface Public Launch Mode
 * (Public Website + Super Admin Panel only, with Buyer/Owner/Broker/Builder
 * dashboards and public user accounts postponed).
 *
 * Defaults to `true` in development/staging/production unless explicitly disabled
 * via `PUBLIC_LAUNCH_MODE="false"`. In automated Vitest unit tests (`NODE_ENV === "test"`),
 * defaults to `false` unless `TEST_PUBLIC_LAUNCH_MODE="true"` is set so existing multi-role
 * unit test suites remain runnable alongside public-launch test suites.
 */
export function isPublicLaunchMode(): boolean {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    const testFlag = process.env.TEST_PUBLIC_LAUNCH_MODE;
    if (typeof testFlag === "string") {
      return testFlag.trim().toLowerCase() === "true";
    }
    return false;
  }

  const raw =
    process.env.PUBLIC_LAUNCH_MODE ??
    process.env.NEXT_PUBLIC_PUBLIC_LAUNCH_MODE;

  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    if (normalized === "false" || normalized === "0" || normalized === "no") {
      return false;
    }
    if (normalized === "true" || normalized === "1" || normalized === "yes") {
      return true;
    }
  }

  return true;
}

export function isAdminConsoleRoleList(roles: readonly PlatformRoleType[]): boolean {
  return roles.some((role) => ADMIN_CONSOLE_ROLES.includes(role));
}

export function isAdminActor(
  actor: AuthorizationActor | null | undefined
): boolean {
  if (!actor || !actor.isAuthenticated) return false;
  return (
    isAdminConsoleRoleList(actor.roles) ||
    hasPermission(actor, "admin:access_dashboard")
  );
}

/**
 * Throws a 403 AuthServiceError when a postponed future module API is called
 * while `isPublicLaunchMode()` is active (unless the caller is an authorized Admin).
 */
export function assertFutureModuleAvailable(
  actor: AuthorizationActor | null | undefined,
  moduleLabel = "This business dashboard module"
): void {
  if (!isPublicLaunchMode()) return;
  if (isAdminActor(actor)) return;

  throw new AuthServiceError(
    "FORBIDDEN",
    `${moduleLabel} is not enabled in the current public release.`,
    403
  );
}

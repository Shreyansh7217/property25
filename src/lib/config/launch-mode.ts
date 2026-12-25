import { hasPermission, type AuthorizationActor } from "@/lib/auth/rbac";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import type { PlatformRoleType } from "@/types";

const ADMIN_CONSOLE_ROLES: readonly PlatformRoleType[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
  "SUPPORT_STAFF",
] as const;

export function isPublicWaitlistMode(): boolean {
  const raw = process.env.PUBLIC_WAITLIST_MODE;
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    if (["false", "0", "no"].includes(normalized)) return false;
    if (["true", "1", "yes"].includes(normalized)) return true;
  }

  return false;
}

/**
 * Returns true only when property25 is explicitly opted into Two-Surface Public Launch Mode
 * via `PUBLIC_LAUNCH_MODE="true"` (or `TEST_PUBLIC_LAUNCH_MODE="true"` in Vitest).
 * Defaults to `false` across development, staging, production, and tests so the full
 * marketplace, accounts, posting, enquiries, and dashboards remain open and functional.
 */
export function isPublicLaunchMode(): boolean {
  if (isPublicWaitlistMode()) return true;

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

  return false;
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

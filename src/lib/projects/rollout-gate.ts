import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";

/**
 * Default-Deny Rollout Boundary for BE-04 Admin Project & Developer Management
 * (Phases 01, 32 & 33).
 *
 * CRITICAL GOVERNANCE GUARANTEES:
 * - Does NOT alter `src/modules/features/registry.ts` or MongoDB `platform_feature_flags`.
 * - Defaults strictly to LOCKED (`false`) in local, staging, and production launch configurations.
 * - Can ONLY be explicitly enabled via controlled rollout flag `ENABLE_ADMIN_PROJECT_MANAGEMENT=true`
 *   (or isolated test configuration via `vi.stubEnv`).
 * - NEVER authorizes Builder/Owner/Broker/Buyer accounts — strictly requires Super Admin / Admin
 *   moderation authorization (`admin:access_dashboard` + `property:moderate`).
 */

export class ProjectRolloutLockedError extends Error {
  public readonly statusCode = 403;
  public readonly code = "FEATURE_LOCKED";
  public readonly featureKey = "admin_projects_and_developers";

  constructor(
    message = "Project & Developer Management is implemented behind a default-deny rollout gate and is currently locked."
  ) {
    super(message);
    this.name = "ProjectRolloutLockedError";
  }
}

export function isAdminProjectManagementRolloutEnabled(): boolean {
  return process.env.ENABLE_ADMIN_PROJECT_MANAGEMENT === "true";
}

/**
 * Enforces authentication, Super Admin RBAC, and the default-deny rollout gate on
 * every Admin Project & Developer API route and service entry point.
 */
export function assertAdminProjectManagementAccess(
  actor: AuthorizationActor,
  options?: { bypassRolloutGateForDiagnostics?: boolean }
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Super Admin authentication is required to access Project & Developer Management.",
      401,
      "UNAUTHENTICATED"
    );
  }

  const isAuthorizedAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    (hasPermission(actor, "admin:access_dashboard") &&
      hasPermission(actor, "property:moderate"));

  if (!isAuthorizedAdmin) {
    throw new AuthorizationError(
      "Only authorized Super Admin operators may manage projects and developers. Builder Dashboard remains locked.",
      403,
      "FORBIDDEN"
    );
  }

  if (
    !options?.bypassRolloutGateForDiagnostics &&
    !isAdminProjectManagementRolloutEnabled()
  ) {
    throw new ProjectRolloutLockedError();
  }
}

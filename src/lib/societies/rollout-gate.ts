import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";

/**
 * property25 — Default-Deny Rollout Boundary for Module A: Housing Society Engine
 * (BE-06 Phases 01, 19, 22, 24, 25).
 *
 * CRITICAL GOVERNANCE RULE:
 * - Does NOT alter `src/modules/features/registry.ts` or MongoDB `platform_feature_flags`.
 * - Remains LOCKED (default-deny) until `ENABLE_SOCIETY_ENGINE=true` is explicitly authorized.
 * - Blocks unauthenticated users (401), non-Super-Admin roles including Builder/Broker/Owner/Buyer (403),
 *   and unauthorized rollout access (403 `FEATURE_LOCKED`).
 */

export const SOCIETY_ENGINE_ROLLOUT_KEY = "housing_society_engine";

export class SocietyRolloutLockedError extends Error {
  readonly code = "FEATURE_LOCKED";
  readonly statusCode = 403;
  readonly featureKey = SOCIETY_ENGINE_ROLLOUT_KEY;

  constructor(
    message = "Housing Society Management & Discovery is implemented behind property25's default-deny rollout gate and is currently locked."
  ) {
    super(message);
    this.name = "SocietyRolloutLockedError";
  }
}

export function isSocietyEngineRolloutEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return (env.ENABLE_SOCIETY_ENGINE ?? "").trim().toLowerCase() === "true";
}

export function assertPublicSocietyRolloutEnabled(
  env: Record<string, string | undefined> = process.env
): void {
  if (!isSocietyEngineRolloutEnabled(env)) {
    throw new SocietyRolloutLockedError(
      "Public Housing Society Directory is not yet enabled for public launch."
    );
  }
}

export function assertAdminSocietyManagementAccess(
  actor: AuthorizationActor,
  env: Record<string, string | undefined> = process.env
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Super Admin authentication is required.",
      401,
      "UNAUTHENTICATED"
    );
  }
  assertPermission(actor, "admin:access_dashboard");
  if (!actor.roles.includes("SUPER_ADMIN") && !actor.roles.includes("ADMIN")) {
    throw new AuthorizationError(
      "Only authorized Super Admin users may manage Housing Society records.",
      403,
      "FORBIDDEN"
    );
  }
  if (!isSocietyEngineRolloutEnabled(env)) {
    throw new SocietyRolloutLockedError();
  }
}

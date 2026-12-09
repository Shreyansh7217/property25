import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import type { FeatureKey } from "@/modules/features/registry";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { BillingRolloutLockedError } from "@/modules/billing/errors";

export type MonetizationFeatureKey =
  | "payments_and_checkout"
  | "subscriptions_management"
  | "advertisement_management";

/**
 * Evaluates whether a monetization feature is enabled.
 *
 * CRITICAL GOVERNANCE GUARANTEES (BE-09 Phases 01 & 12):
 * 1. Always consults the authoritative Feature Registry (`isFeatureEnabledServer`)
 *    without modifying `registry.ts`, `service.ts`, or MongoDB `platform_feature_flags`.
 * 2. In production (`NODE_ENV === "production"`, `APP_ENV === "production"`, or
 *    `VERCEL_ENV === "production"`) OR when `PUBLIC_LAUNCH_MODE=true`, ALWAYS returns
 *    strictly the registry state (which is `false` for IN_DEVELOPMENT modules).
 * 3. Only in strictly isolated non-production test processes (`VITEST` with
 *    `TEST_ENABLE_MONETIZATION=true`, or local non-prod `next dev` with
 *    `PUBLIC_LAUNCH_MODE=false` AND `LSF_TEST_ENABLE_MONETIZATION=true`) can test
 *    automation exercise the implemented endpoints. Zero header/query/cookie bypass!
 */
export async function isMonetizationFeatureEnabled(
  featureKey: MonetizationFeatureKey,
  options?: { environment?: string }
): Promise<boolean> {
  const registryActive = await isFeatureEnabledServer(featureKey, options);
  if (registryActive) return true;

  // Hard production and public-launch lockout: NEVER bypassable in production
  if (
    process.env.NODE_ENV === "production" ||
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    isPublicLaunchMode()
  ) {
    return false;
  }

  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return process.env.TEST_ENABLE_MONETIZATION === "true";
  }

  return process.env.LSF_TEST_ENABLE_MONETIZATION === "true";
}

export async function assertMonetizationFeatureEnabled(
  featureKey: MonetizationFeatureKey,
  customLabel?: string
): Promise<void> {
  const enabled = await isMonetizationFeatureEnabled(featureKey);
  if (!enabled) {
    throw new BillingRolloutLockedError(
      featureKey,
      `${customLabel ?? featureKey} is intentionally locked in the current property25 release.`
    );
  }
}

export async function assertBillingAdminAccess(
  actor: AuthorizationActor,
  featureKey: MonetizationFeatureKey,
  areaLabel = "Super Admin Billing & Monetization"
): Promise<void> {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      `Super Admin authentication is required to access ${areaLabel}.`,
      401,
      "UNAUTHENTICATED"
    );
  }

  const isAuthorizedAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    (hasPermission(actor, "admin:access_dashboard") &&
      hasPermission(actor, "admin:manage_system_settings"));

  if (!isAuthorizedAdmin) {
    throw new AuthorizationError(
      `Only authorized Super Admin operators may manage ${areaLabel}.`,
      403,
      "FORBIDDEN"
    );
  }

  await assertMonetizationFeatureEnabled(featureKey, areaLabel);
}

export interface CapabilityCheckInput {
  actor: AuthorizationActor;
  platformFeatureKey: FeatureKey;
  requiredRoleCheck?: (actor: AuthorizationActor) => boolean;
  organizationId?: string | null;
  requiresOrgBillingPermission?: boolean;
  hasActiveEntitlement?: boolean;
  entitlementRequired?: boolean;
  resourceAccessValid?: boolean;
}

export interface CapabilityCheckResult {
  allowed: boolean;
  deniedReason:
    | "PLATFORM_FEATURE_LOCKED"
    | "UNAUTHENTICATED"
    | "ROLE_UNAUTHORIZED"
    | "ORGANIZATION_UNAUTHORIZED"
    | "ENTITLEMENT_REQUIRED"
    | "RESOURCE_UNAUTHORIZED"
    | null;
  message: string | null;
}

/**
 * Phase 12 — Authoritative 5-layer Capability Guard:
 * A paid entitlement NEVER overrides a platform feature lock!
 * Checks in strict order:
 * 1. Platform feature is enabled.
 * 2. Account is authenticated and role is authorized.
 * 3. Organization membership / billing permission is valid (if org-scoped).
 * 4. Paid/active entitlement is present (if required).
 * 5. Resource-level access is valid.
 */
export async function evaluateCapabilityAccess(
  input: CapabilityCheckInput
): Promise<CapabilityCheckResult> {
  // 1. Authoritative platform feature lock — NEVER overridden by payment/subscription!
  const platformEnabled =
    input.platformFeatureKey === "payments_and_checkout" ||
    input.platformFeatureKey === "subscriptions_management" ||
    input.platformFeatureKey === "advertisement_management"
      ? await isMonetizationFeatureEnabled(input.platformFeatureKey)
      : await isFeatureEnabledServer(input.platformFeatureKey);

  if (!platformEnabled) {
    return {
      allowed: false,
      deniedReason: "PLATFORM_FEATURE_LOCKED",
      message: `Platform feature "${input.platformFeatureKey}" is locked. Paid entitlements cannot override platform feature locks.`,
    };
  }

  // 2. Authentication & Role
  if (!input.actor.isAuthenticated || !input.actor.userId) {
    return {
      allowed: false,
      deniedReason: "UNAUTHENTICATED",
      message: "Authentication is required.",
    };
  }

  if (input.requiredRoleCheck && !input.requiredRoleCheck(input.actor)) {
    return {
      allowed: false,
      deniedReason: "ROLE_UNAUTHORIZED",
      message: "Your account role is not authorized for this capability.",
    };
  }

  // 3. Organization authorization
  if (input.organizationId) {
    const isSuperAdmin = input.actor.roles.includes("SUPER_ADMIN");
    const membership = input.actor.organizations.find(
      (org) => org.organizationId === input.organizationId && org.isActive
    );
    if (!isSuperAdmin && !membership) {
      return {
        allowed: false,
        deniedReason: "ORGANIZATION_UNAUTHORIZED",
        message: "You do not belong to the specified organization.",
      };
    }
    if (
      input.requiresOrgBillingPermission &&
      !isSuperAdmin &&
      !hasPermission(input.actor, "organization:manage_billing", input.organizationId)
    ) {
      return {
        allowed: false,
        deniedReason: "ORGANIZATION_UNAUTHORIZED",
        message: "Organization billing permission is required for this operation.",
      };
    }
  }

  // 4. Paid entitlement check (only evaluated AFTER platform lock passes)
  if (input.entitlementRequired && !input.hasActiveEntitlement) {
    return {
      allowed: false,
      deniedReason: "ENTITLEMENT_REQUIRED",
      message: "An active verified entitlement is required for this capability.",
    };
  }

  // 5. Resource-level access
  if (input.resourceAccessValid === false) {
    return {
      allowed: false,
      deniedReason: "RESOURCE_UNAUTHORIZED",
      message: "Resource-level access check failed.",
    };
  }

  return { allowed: true, deniedReason: null, message: null };
}

import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { MarketIntelligenceRolloutLockedError } from "@/modules/market-intelligence/errors";

/**
 * property25 — Default-Deny Rollout Gate for BE-11 Valuation &
 * Advanced Market Intelligence (Phases 01, 20, 35, 36).
 *
 * CRITICAL GOVERNANCE GUARANTEES:
 * - ZERO edits to `src/modules/features/registry.ts`, `src/modules/features/service.ts`,
 *   or MongoDB `platform_feature_flags`.
 * - `advanced_analytics`, `ai_property_matching`, and all Future & Locked features remain LOCKED.
 * - Existing public calculators (`/resources/rental-yield-calculator`, `/resources/emi-calculator`, etc.)
 *   and existing public locality pages (`/cities/[city]/[locality]`, `/localities/compare`) remain 100% ACTIVE.
 * - All newly added BE-11 Valuation Tools, Market Intelligence APIs, Scheduled Snapshot Jobs,
 *   and Super Admin Business Intelligence pages default strictly to LOCKED (`false`) in production
 *   and in `PUBLIC_LAUNCH_MODE=true`.
 * - Only isolated non-production test environments (`VITEST` + `TEST_ENABLE_MARKET_INTELLIGENCE="true"`,
 *   or isolated non-prod dev server with `PUBLIC_LAUNCH_MODE=false` + `LSF_TEST_ENABLE_MARKET_INTELLIGENCE="true"`)
 *   may exercise these endpoints during automated QA. Zero header/query/cookie bypass!
 */

export function isMarketIntelligenceModuleEnabled(): boolean {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    process.env.PUBLIC_LAUNCH_MODE === "true" ||
    isPublicLaunchMode()
  ) {
    return false;
  }

  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return process.env.TEST_ENABLE_MARKET_INTELLIGENCE === "true";
  }

  return process.env.LSF_TEST_ENABLE_MARKET_INTELLIGENCE === "true";
}

export function assertMarketIntelligenceModuleEnabled(
  areaLabel = "Valuation & Advanced Market Intelligence"
): void {
  if (!isMarketIntelligenceModuleEnabled()) {
    throw new MarketIntelligenceRolloutLockedError(
      `${areaLabel} is intentionally locked in the current property25 release.`
    );
  }
}

export function assertMarketIntelligenceAdminAccess(
  actor: AuthorizationActor,
  areaLabel = "Super Admin Business Intelligence"
): void {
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
      `Only authorized Super Admin operators may access ${areaLabel}.`,
      403,
      "FORBIDDEN"
    );
  }

  assertMarketIntelligenceModuleEnabled(areaLabel);
}

/**
 * Phase 17 — Supervised Machine Learning Valuation Model Gate:
 * Always disabled (`false`) until authorized closed transaction ground-truth data
 * passes out-of-time backtesting, bias/fairness review, and stakeholder sign-off.
 */
export function isSupervisedMlValuationEnabled(): boolean {
  return false;
}

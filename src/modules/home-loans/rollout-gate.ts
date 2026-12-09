import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { HomeLoanRolloutLockedError } from "@/modules/home-loans/errors";

/**
 * property25 — Default-Deny Rollout Gate for BE-10 Home Loans & Banking Ecosystem
 * (Phases 01, 24, 33, 46).
 *
 * CRITICAL GOVERNANCE GUARANTEES:
 * - Zero changes to `src/modules/features/registry.ts`, `src/modules/features/service.ts`,
 *   or MongoDB `platform_feature_flags`.
 * - Existing public calculators (`/resources/emi-calculator`, `/resources/affordability-calculator`,
 *   `/resources/down-payment-calculator`, `/resources/home-loan-comparison`) are NOT gated by this
 *   boundary and remain 100% ACTIVE and accessible.
 * - Home Loan Discovery Catalog, Loan Applications, Partner Referrals, Lender Callbacks, and
 *   Super Admin Loan Management default strictly to LOCKED (`false`) in production and in
 *   `PUBLIC_LAUNCH_MODE=true`.
 * - Only isolated non-production test processes (`VITEST` + `TEST_ENABLE_HOME_LOANS="true"`,
 *   or local non-prod `next dev` with `PUBLIC_LAUNCH_MODE=false` + `LSF_TEST_ENABLE_HOME_LOANS="true"`)
 *   can exercise these endpoints during automated QA. Zero header/query/cookie bypass!
 */

export function isHomeLoansModuleEnabled(): boolean {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    isPublicLaunchMode()
  ) {
    return false;
  }

  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return process.env.TEST_ENABLE_HOME_LOANS === "true";
  }

  return process.env.LSF_TEST_ENABLE_HOME_LOANS === "true";
}

export function assertHomeLoansModuleEnabled(areaLabel = "Home Loans & Banking"): void {
  if (!isHomeLoansModuleEnabled()) {
    throw new HomeLoanRolloutLockedError(
      `${areaLabel} is intentionally locked in the current property25 release.`
    );
  }
}

export function assertHomeLoansAdminAccess(
  actor: AuthorizationActor,
  areaLabel = "Home Loans Management"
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

  assertHomeLoansModuleEnabled(areaLabel);
}

/**
 * Phase 24 — Private Encrypted Document Vault Gate:
 * Always disabled (`false`) until encrypted private object storage + malware scanning
 * (separate from public property image CDN/folders) is explicitly configured and verified!
 */
export function isPrivateLoanDocumentVaultEnabled(): boolean {
  return false;
}

/**
 * Phase 27 — Guest Loan Application Gate:
 * Remains strictly locked (`false`) until explicit future stakeholder & security approval.
 */
export function isGuestLoanApplicationEnabled(): boolean {
  return false;
}

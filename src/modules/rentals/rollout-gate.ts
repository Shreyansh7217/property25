import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { RentalRolloutLockedError } from "@/modules/rentals/errors";

/**
 * property25 — Default-Deny Rollout Gate for BE-12 Rental Property Management,
 * Digital Tenancy, Agreements, Rent Ledgers, Maintenance & NRI Services (Phases 01, 42–44, 60).
 *
 * CRITICAL GOVERNANCE GUARANTEES:
 * - ZERO edits to `src/modules/features/registry.ts`, `src/modules/features/service.ts`,
 *   or MongoDB `platform_feature_flags`.
 * - Owner Dashboard, Tenant Dashboard, Buyer/Broker/Builder Dashboards, Payments,
 *   Subscriptions, CRM, Enquiries, Advanced Analytics, AI, WhatsApp & Voice stay LOCKED.
 * - All BE-12 routes and APIs default strictly to LOCKED (`false`) in production and
 *   in `PUBLIC_LAUNCH_MODE=true`.
 */

export function isRentalManagementModuleEnabled(): boolean {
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
    return process.env.TEST_ENABLE_RENTAL_MANAGEMENT === "true";
  }

  return process.env.LSF_TEST_ENABLE_RENTAL_MANAGEMENT === "true";
}

export function assertRentalManagementModuleEnabled(
  areaLabel = "Rental Property Management"
): void {
  if (!isRentalManagementModuleEnabled()) {
    throw new RentalRolloutLockedError(
      `${areaLabel} is intentionally locked in the current property25 release.`
    );
  }
}

export function assertRentalActorAuthenticated(
  actor: AuthorizationActor,
  areaLabel = "Rental Property Management"
): string {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      `Authentication is required to access ${areaLabel}.`,
      401,
      "UNAUTHENTICATED"
    );
  }
  assertRentalManagementModuleEnabled(areaLabel);
  return actor.userId;
}

export function assertRentalAdminAccess(
  actor: AuthorizationActor,
  areaLabel = "Super Admin Rental Management"
): string {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      `Super Admin authentication is required to access ${areaLabel}.`,
      401,
      "UNAUTHENTICATED"
    );
  }

  const isSuperAdmin =
    actor.roles.includes("SUPER_ADMIN") ||
    (hasPermission(actor, "admin:access_dashboard") &&
      hasPermission(actor, "admin:manage_system_settings"));

  if (!isSuperAdmin) {
    throw new AuthorizationError(
      `Only authorized Super Admin operators may access ${areaLabel}.`,
      403,
      "FORBIDDEN"
    );
  }

  assertRentalManagementModuleEnabled(areaLabel);
  return actor.userId;
}

/**
 * Phase 12 & 22 — Sensitive Identity Document Upload Vault Gate:
 * Hard-locked (`false`) until encrypted private object storage, malware scanning,
 * retention automation, and legal/DPDP review are completed.
 */
export function isPrivateKycDocumentUploadEnabled(): boolean {
  return false;
}

/**
 * Phase 25 — Live Rent Collection Payments Gate:
 * Hard-locked (`false`) because Payments remains locked in launch mode.
 */
export function isLiveRentCollectionEnabled(): boolean {
  return false;
}

/**
 * Phase 30 — Automated Late Fee Enforcement Gate:
 * Hard-locked (`false`) pending state-level legal verification & stakeholder approval.
 */
export function isLateFeeAutoEnforcementEnabled(): boolean {
  return false;
}

/**
 * Phase 41 — NRI Cross-Border Remittance / Tax Withholding Automation Gate:
 * Hard-locked (`false`) — property25 is not an Authorized Dealer bank or CA firm.
 */
export function isCrossBorderRemittanceEnabled(): boolean {
  return false;
}

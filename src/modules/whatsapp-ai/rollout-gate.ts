import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { WhatsappAiRolloutLockedError } from "@/modules/whatsapp-ai/errors";

/**
 * property25 — Default-Deny Rollout Gate for BE-13 Meta WhatsApp Cloud API,
 * Multi-Agent Shared Inbox, AI Property Matching, AI Chatbot & Automation Studio
 * (Phases 01, 20, 42, 52, 53).
 *
 * CRITICAL GOVERNANCE GUARANTEES:
 * - ZERO modifications to `src/modules/features/registry.ts`, `src/modules/features/service.ts`,
 *   or MongoDB `platform_feature_flags`.
 * - `whatsapp_automation`, `ai_chatbot`, `ai_property_matching`, `ai_voice_calling`,
 *   `advanced_crm_modules`, `admin_enquiries_and_listing_requests`, and all Dashboards remain LOCKED.
 * - Live outbound WhatsApp messaging & live production AI chatbot execution remain strictly disabled.
 */

export function isWhatsappAiModuleEnabled(): boolean {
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
    return process.env.TEST_ENABLE_WHATSAPP_AI === "true";
  }

  return process.env.LSF_TEST_ENABLE_WHATSAPP_AI === "true";
}

export function assertWhatsappAiModuleEnabled(
  areaLabel = "WhatsApp CRM & AI Property Assistant"
): void {
  if (!isWhatsappAiModuleEnabled()) {
    throw new WhatsappAiRolloutLockedError(
      `${areaLabel} is intentionally locked in the current property25 release.`
    );
  }
}

export function assertWhatsappAiAgentAuthenticated(
  actor: AuthorizationActor,
  areaLabel = "WhatsApp Shared Inbox"
): string {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      `Authentication is required to access ${areaLabel}.`,
      401,
      "UNAUTHENTICATED"
    );
  }
  assertWhatsappAiModuleEnabled(areaLabel);
  return actor.userId;
}

export function assertWhatsappAiAdminAccess(
  actor: AuthorizationActor,
  areaLabel = "Super Admin Communications & AI Governance"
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

  assertWhatsappAiModuleEnabled(areaLabel);
  return actor.userId;
}

/** Hard-locked in BE-13: ZERO real WhatsApp messages dispatched to customers! */
export function isLiveWhatsappDispatchEnabled(): boolean {
  return false;
}

/** Hard-locked in BE-13: ZERO autonomous production AI chatbot replies! */
export function isLiveAiChatbotProductionEnabled(): boolean {
  return false;
}

/** Hard-locked in BE-13: ZERO bulk broadcast campaigns! */
export function isBulkBroadcastCampaignEnabled(): boolean {
  return false;
}

/**
 * Mobile Push Notification Readiness Module (BE-14 Phases 34–36)
 * - Live push delivery is strictly disabled (`PUSH_DELIVERY_LIVE = false`).
 * - Never requests notification permission at app startup.
 * - Never sends promotional pushes or touches historic notification outbox queues.
 */

export const PUSH_DELIVERY_LIVE = false;

export interface PushReadinessStatus {
  pushDeliveryLive: false;
  providerStatus: "CONFIGURATION_BLOCKED_NOT_LIVE";
  supportedFutureEvents: readonly string[];
  notice: string;
}

export function getPushReadinessStatus(): PushReadinessStatus {
  return {
    pushDeliveryLive: false,
    providerStatus: "CONFIGURATION_BLOCKED_NOT_LIVE",
    supportedFutureEvents: [
      "SAVED_SEARCH_UPDATE",
      "LISTING_STATUS_UPDATE",
      "PROPERTY_ENQUIRY_RESPONSE",
      "SITE_VISIT_REMINDER",
      "ACCOUNT_SECURITY_NOTICE",
    ],
    notice:
      "Push notification device registration is architected for future activation. Real push delivery remains disabled until APNs/FCM credentials, user opt-in consent, and release approval are complete.",
  };
}

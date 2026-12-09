import { getMongooseModel } from "@/models/registry";

export const PlatformFeatureFlagModel = getMongooseModel("PlatformFeatureFlag");
export const AuditLogModel = getMongooseModel("AuditLog");
export const SystemTelemetryEventModel = getMongooseModel(
  "SystemTelemetryEvent"
);
export const NotificationModel = getMongooseModel("Notification");
export const NotificationTemplateModel = getMongooseModel(
  "NotificationTemplate"
);
export const NotificationTemplateRevisionModel = getMongooseModel(
  "NotificationTemplateRevision"
);
export const ScheduledReminderModel = getMongooseModel("ScheduledReminder");
export const NotificationPlatformSettingsModel = getMongooseModel(
  "NotificationPlatformSettings"
);
export const NotificationOutboxEventModel = getMongooseModel(
  "NotificationOutboxEvent"
);
export const SubscriptionModel = getMongooseModel("Subscription");
export const PaymentModel = getMongooseModel("Payment");

# BhumiSetu — Centralized Notification & Communication Architecture

## 1. Architectural Overview

BhumiSetu's Notification & Communication Engine connects property posting, moderation, enquiries, brokerage CRM, agency memberships, site visits, follow-ups, saved searches, support tickets, and account security into one unified, event-driven system.

| Module | File | Responsibility |
| --- | --- | --- |
| `NotificationService` | `src/modules/notifications/service.ts` | Unified `dispatchNotificationEvent`, `createUserNotification`, bounded bell summary (`getBellNotificationsSummary`), full Notification Center queries (`listUserNotifications`), read/unread/archive mutations (`mutateUserNotificationState`), and user preference enforcement (`isCategoryChannelEnabledForUser`). |
| `EventRegistry & Templates` | `src/modules/notifications/event-registry.ts` | Strongly typed `NOTIFICATION_EVENT_REGISTRY` (30+ business events), 22 default templates (`DEFAULT_NOTIFICATION_TEMPLATES`), strict variable allowlist interpolation (`interpolateTemplateSafe`), and branded HTML + plain-text email renderer (`renderBrandedNotificationEmail`). |
| `Channel Providers` | `src/modules/notifications/providers.ts` | Pluggable Email (`Resend` / `.local-mail`), SMS (`MSG91` DLT / `Twilio`), and WhatsApp (`Meta WhatsApp Cloud API`) adapters, provider health inspection (`getNotificationProvidersHealth`), privacy masking (`maskRecipientIdentifier`), and server-enforced demo contact safeguard (`isDemoOrReservedRecipient`). |
| `Outbox Worker` | `src/modules/crm/notifications-outbox.ts` | Durable PostgreSQL transactional outbox (`enqueueOutboxEvents`, `processNotificationOutboxBatch`) with worker lease claiming (`lockedAt` / `lockedByWorker`), stale lease recovery, preference re-verification at dispatch time, exponential backoff with jitter, and dead-letter handling. |
| `Reminder Scheduler` | `src/modules/notifications/scheduler.ts` | Persistent `ScheduledReminder` engine (`scheduleSiteVisitReminders`, `scheduleLeadFollowUpReminder`, `cancelObsoleteScheduledReminders`, `processDueScheduledReminders`) and Saved-Search Alert Evaluator (`evaluateSavedSearchAlerts`). |
| `Admin Operations` | `src/modules/notifications/admin-service.ts` | Super Admin overview metrics, template draft/publish/revision restore, authorized test dispatch, masked delivery logs, outbox & reminder queue controls, and operational settings. |

---

## 2. Non-Blocking Event Workflow

1. Business service completes its primary database transaction (`Property`, `Enquiry`, `Lead`, `SiteVisit`, `LeadFollowUp`, `SupportTicket`, `OrganizationInvitation`).
2. `createUserNotification` / `dispatchNotificationEvent` persists the in-app `Notification` and enqueues `NotificationOutboxEvent` records with unique `idempotencyKey`s.
3. External provider calls (`Resend`, `MSG91`, `Meta WhatsApp Cloud API`) execute asynchronously via `processNotificationOutboxBatch` so provider latency or outages never block user-facing HTTP requests.

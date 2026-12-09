# Notification Engine — Verification & Test Results

## 1. Automated Unit, Security & UI Suites

- **`tests/notifications-prompt17.test.ts` (11/11 passed)**:
  - Verifies 30+ `NOTIFICATION_EVENT_REGISTRY` definitions and 22 `DEFAULT_NOTIFICATION_TEMPLATES` (including all 20 required email templates).
  - Verifies strict variable interpolation (`interpolateTemplateSafe`), HTML escaping, unknown placeholder stripping (`{{passwordHash}}`), and branded HTML/plain-text rendering.
  - Verifies `isSafeNotificationActionUrl` blocks `javascript:`, `data:`, `//evil.com`, and `..` traversal.
  - Verifies suspended/revoked agency members (`status !== "ACTIVE"`) never receive agency notifications.
  - Verifies demo contacts (`@avenueindia.local`, `@example.com`, `+91900000xxxx`) are intercepted as `SIMULATED` (`demo-sandbox-guard`).
  - Verifies WhatsApp opt-out suppression (`SUPPRESSED`) and recipient masking (`su***@bhumisetu.in`, `******3456`).
  - Verifies category × channel user preferences and mandatory `ACCOUNT` security lock (`securityAlerts: true`).
- **`tests/notifications-prompt17-ui.test.tsx` (4/4 passed)**:
  - Verifies `GlobalNotificationBell` unread badge, dropdown dialog, and mark-all-read flow.
  - Verifies `NotificationCenterWorkspace` category filter chips, search, and read/archive controls.
  - Verifies `NotificationPreferencesConsole` mandatory security lock and save workflow.
  - Verifies `AdminNotificationsWorkspace` across Overview, Templates, Delivery Logs, Queue, Settings, and CMS tabs.

## 2. Live PostgreSQL E2E Verification (`bhumisetu_dev`)

- Verified end-to-end against live PostgreSQL `bhumisetu_dev`:
  - Property approval, enquiry notification, lead assignment, site visit confirmation + reminder scheduling (`24h` and `day-of`), site visit cancellation invalidating pending reminders (`CANCELLED` / `SKIPPED_OBSOLETE`), follow-up reminder dispatch, saved-search alert deduplication (`SavedSearchAlertMatch`), template draft/publish/restore, preference enforcement, and demo outbound simulation (`SIMULATED`), with `0` leftover E2E test rows.

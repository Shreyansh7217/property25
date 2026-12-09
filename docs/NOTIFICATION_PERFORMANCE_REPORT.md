# Notification Engine — Performance & Stability Report

## 1. Zero Blocking on User-Facing Requests

- All external provider network calls (`Resend`, `MSG91`, `Meta WhatsApp Cloud API`) are decoupled from user-facing property, enquiry, site visit, and support requests via the PostgreSQL `NotificationOutboxEvent` table.
- Even if an external email or WhatsApp API times out (`10s` `AbortSignal.timeout`), property approvals, enquiry submissions, and site visit confirmations complete immediately in PostgreSQL.

## 2. Controlled Visibility-Aware Bell Polling

- `GlobalNotificationBell` (`src/components/notifications/global-notification-bell.tsx`) queries `/api/notifications/bell`, which runs an indexed count (`@@index([userId, archivedAt, readAt, createdAt])`) and fetches at most `8` recent items (`take: 8`).
- Polling defaults to `25` seconds, **pauses automatically when `document.visibilityState !== "visible"`**, prevents overlapping requests (`inFlightRef`), and applies exponential backoff (`up to 8x`) on network errors.
- Unauthenticated public pages do not mount `GlobalNotificationBell` in `ResponsiveNavigation` (`{isAuthenticated ? <GlobalNotificationBell /> : null}`), adding zero database queries to anonymous traffic.

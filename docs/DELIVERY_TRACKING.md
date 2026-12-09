# Notification Delivery Lifecycle & Tracking

## 1. Outbox Delivery Statuses (`OutboxDeliveryStatus`)

Each row in `NotificationOutboxEvent` transitions through explicit, truthful states:
- `PENDING` / `QUEUED`: Enqueued and awaiting worker claim.
- `PROCESSING`: Claimed by a worker with a 120-second lease (`lockedAt`, `lockedByWorker`).
- `PROVIDER_ACCEPTED` / `SENT`: External provider (`Resend`, `MSG91`, `Meta WhatsApp Cloud API`) accepted the dispatch request and returned `providerMessageId`.
- `DELIVERED`: Confirmed via verified provider delivery webhook (`/api/webhooks/whatsapp`).
- `DEV_CAPTURED`: Captured in `.local-mail/` when `AUTH_DEV_MAIL_CAPTURE=true` in development.
- `SIMULATED`: Intercepted by `demo-sandbox-guard` for seeded/demo contacts so no real external message is sent.
- `SUPPRESSED` / `SKIPPED_OPT_OUT`: Blocked due to user channel opt-out or missing WhatsApp consent.
- `NOT_CONFIGURED`: External provider credentials are not configured in `.env`.
- `RETRY_SCHEDULED` / `FAILED`: Transient failure scheduled for exponential backoff retry (`nextAttemptAt`).
- `DEAD_LETTER`: Exhausted `maxAttempts` (`3`); surfaced in `/admin/notifications/queue` for admin inspection.
- `CANCELLED`: Cancelled manually by a Super Admin in `/admin/notifications/queue`.

## 2. Admin Queue Rules

- Administrators with `admin:manage_system_settings` can **Retry** eligible failed jobs (`attemptCount -> 0`, `status -> RETRY_SCHEDULED`) or **Cancel** pending jobs.
- Jobs with `status = "SUPPRESSED"` or `"SKIPPED_OPT_OUT"` cannot be force-retried (`409 Conflict`), honoring user opt-out.
- Administrators can never manually set a job's status to `DELIVERED`.

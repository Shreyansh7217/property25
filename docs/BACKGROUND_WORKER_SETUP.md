# Durable Background Worker & Outbox Setup

## 1. PostgreSQL Transactional Outbox (`NotificationOutboxEvent`)

BhumiSetu uses a PostgreSQL-backed transactional outbox (`src/modules/crm/notifications-outbox.ts`) so that external messaging never blocks user-facing requests and requires no mandatory Redis infrastructure:

1. **Enqueue (`enqueueOutboxEvents`)**:
   - Uses `upsert` on `idempotencyKey` (`@unique`) inside the business transaction or immediately after.
2. **Worker Claim & Lease Recovery (`processNotificationOutboxBatch`)**:
   - Automatically recovers any `PROCESSING` rows whose `lockedAt` lease is older than `120` seconds (`status -> RETRY_SCHEDULED`).
   - Atomically claims eligible rows (`status IN ("PENDING", "QUEUED", "FAILED", "RETRY_SCHEDULED")`, `nextAttemptAt <= NOW()`, `attemptCount < maxAttempts`) by setting `status = "PROCESSING"`, `lockedAt = NOW()`, `lockedByWorker = workerId`, and `attemptCount = attemptCount + 1`.
3. **Exponential Backoff with Jitter**:
   - Transient failures compute `backoffSeconds = 2^(attemptCount) * 300 + random(15..45)` and schedule `nextAttemptAt`.
   - Once `attemptCount >= maxAttempts` (default `3`), the row transitions to `DEAD_LETTER` for admin inspection in `/admin/notifications/queue`.

## 2. Triggering the Worker in Development & Production

- **API Cron / Scheduler Endpoint**:
  - `POST /api/crm/jobs/reminders` (supports `CRON_SECRET` bearer header or Super Admin session)
  - `POST /api/admin/notifications/overview` with `{ "job": "ALL" }`
- **Admin UI Trigger**:
  - Click **Run Worker & Reminders Now** in `/admin/notifications` or `/admin/notifications/queue`.

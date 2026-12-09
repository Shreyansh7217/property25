# CRM Notifications & Outbox

## Multi-Channel Delivery Architecture
1. **In-App Notifications (`Notification`)**: Created inside the originating Prisma transaction on buyer enquiry creation, site visit confirmation/reschedule/cancellation, lead assignment, and due follow-up reminders.
2. **Durable Outbox (`NotificationOutboxEvent`)**:
   - Enqueued transactionally with unique `idempotencyKey` (`enqueueOutboxEvents`) so retries or duplicate transactions never enqueue duplicate external messages.
   - Status lifecycle: `PENDING` -> `PROCESSING` -> `SENT` | `DEV_CAPTURED` | `NOT_CONFIGURED` | `FAILED` | `DEAD_LETTER` | `SKIPPED_OPT_OUT`.
3. **Email Delivery (`deliverCrmNotificationEmail`)**:
   - Uses Resend API when configured; captures safely in development/local mode (`DEV_CAPTURED`) or records `NOT_CONFIGURED` when unconfigured without claiming live SMTP delivery.
4. **Admin Outbox Inspection & Retry**:
   - Visible in `/admin/enquiries`, `/admin/leads`, and `/admin/site-visits` (`Notification Outbox` tab) with explicit retry trigger (`POST /api/admin/crm` `RETRY_OUTBOX`).

# Follow-Up System (Prompt 13)

## Storage & Timezone Policy
- Every `LeadFollowUp.dueAt` timestamp persists in **UTC (`DateTime`)** inside PostgreSQL, with `timezone = "Asia/Kolkata"`.
- Both Broker CRM UI (`/dashboard/broker/leads` & `/dashboard/broker/leads/[id]`) and Owner Portal (`/dashboard/owner/enquiries`) format follow-up times in `Asia/Kolkata` (`en-IN`).

## Scheduling & Actions
- `POST /api/broker/leads/[id]/follow-ups` creates a `PENDING` follow-up and updates `Lead.nextFollowUpAt` + `LeadActivity`.
- `PATCH /api/broker/leads/[id]/follow-ups/[followUpId]` supports `COMPLETE` (records optional `outcome`, refreshes `Lead.nextFollowUpAt` to next pending reminder if any), `RESCHEDULE` (resets `reminderSentAt: null` cleanly), and `CANCEL`.
- `GET /api/broker/follow-ups` buckets tasks into `overdue`, `today` (IST bounds via `getIstDayBoundsUtc`), `upcoming`, and `completed`.

## Idempotent Reminder Dispatch (`POST /api/crm/jobs/reminders`)
- Secured by constant-time `x-crm-cron-secret` header check or authenticated `ADMIN` / `SUPER_ADMIN` session.
- Queries `LeadFollowUp` where `status = "PENDING"`, `reminderSentAt IS NULL`, and `dueAt <= now()`.
- Uses atomic conditional update (`updateMany` with `reminderSentAt: null`) before creating in-app `Notification` and `NotificationOutboxEvent` (`idempotencyKey = followup-reminder:${id}`), guaranteeing repeated cron runs never duplicate reminder notifications.

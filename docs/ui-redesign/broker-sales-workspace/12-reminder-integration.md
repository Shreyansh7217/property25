# 12 — Reminder Integration & Notification Transparency (Prompt 31 / Phase 7)

## Verified Backend Reminder Engine (`src/modules/notifications/scheduler.ts`)
1. **Follow-Up Reminders (`scheduleLeadFollowUpReminder`):**
   - Automatically upserts a persistent `ScheduledReminder` (`reminderType: "FOLLOW_UP_DUE"`, `timezone: "Asia/Kolkata"`, `scheduledAt: dueAt`) whenever a broker creates or reschedules a `LeadFollowUp`.
   - `processDueScheduledReminders` re-verifies live `LeadFollowUp.status === "PENDING"` before dispatching to `/dashboard/broker/notifications` (`actionUrl: /dashboard/broker/leads/[leadId]`), skipping obsolete reminders cleanly.
   - Completing or cancelling a follow-up automatically calls `cancelObsoleteScheduledReminders`.
2. **Site Visit Reminders (`scheduleSiteVisitReminders`):**
   - Whenever a site visit is `CONFIRMED` or `RESCHEDULED`, schedules two persistent IST reminders: **24 hours before** (`SITE_VISIT_UPCOMING_24H`) and **2 hours before** (`SITE_VISIT_DAY_OF_2H`) for both visitor and assigned agent.
   - Marking a visit `CANCELLED`, `DECLINED`, `COMPLETED`, or `NO_SHOW` cancels obsolete reminders automatically.
3. **Honest UI Representation:**
   - `FollowUpScheduleDialog`, `FollowUpRescheduleDialog`, `CalendarEventDetails`, and `SiteVisitCard` surface accurate reminder status copy without inventing unsupported custom reminder lead-time selectors, snooze buttons, or browser push-notification prompts.
   - Notification payloads contain property title, lead reference, and IST schedule — never exposing protected buyer phone numbers or emails.

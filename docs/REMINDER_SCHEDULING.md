# Scheduled Reminders & Saved-Search Alerts Engine

## 1. Site Visit Reminders (`scheduleSiteVisitReminders`)

Located in `src/modules/notifications/scheduler.ts`:
- When a `SiteVisit` transitions to `CONFIRMED` or `RESCHEDULED` inside `respondToSiteVisit` (`src/modules/crm/lead-crm-service.ts`):
  1. `cancelObsoleteScheduledReminders` marks any existing `SCHEDULED` reminders for that `siteVisitId` as `CANCELLED`.
  2. Schedules two `ScheduledReminder` rows per participant (visitor + assigned agent):
     - `SITE_VISIT_UPCOMING_24H` (`24` hours before `scheduledAt`)
     - `SITE_VISIT_DAY_OF_2H` (`2` hours before `scheduledAt` on the day of the visit)
- When a `SiteVisit` is `CANCELLED`, `DECLINED`, `COMPLETED`, or `NO_SHOW`, all pending `ScheduledReminder` rows for that visit are immediately marked `CANCELLED`.
- **Pre-Dispatch Live State Verification**: Immediately before dispatching a due reminder, `processDueScheduledReminders()` queries the live `SiteVisit` row in PostgreSQL. If the visit is no longer `CONFIRMED`/`RESCHEDULED`, the reminder is marked `SKIPPED_OBSOLETE` and never sent.

## 2. Lead Follow-Up Reminders (`scheduleLeadFollowUpReminder`)

- Scheduling or rescheduling a `LeadFollowUp` creates/updates a `ScheduledReminder` (`reminderType = "FOLLOW_UP_DUE"`).
- Completing or cancelling a `LeadFollowUp` immediately cancels its pending `ScheduledReminder`.
- `dispatchDueFollowUpReminders()` processes both `LeadFollowUp` rows and `ScheduledReminder` rows idempotently.

## 3. Saved-Search Alerts (`evaluateSavedSearchAlerts`)

- Evaluates active `SavedSearch` records (`alertFrequency != "OFF"`) against `ACTIVE` published properties matching the saved search's transaction type and location.
- Records each `(savedSearchId, propertyId)` pair in `SavedSearchAlertMatch` (`@@unique([savedSearchId, propertyId])`) so the same user is never notified repeatedly about the same unchanged listing.

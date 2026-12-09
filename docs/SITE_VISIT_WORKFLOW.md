# Site Visit Workflow

## Honest Request vs Confirmation Guarantee
Submitting the public Site Visit form NEVER produces a confirmed appointment automatically:
1. Public `SITE_VISIT_REQUEST` creates `SiteVisit` with `status = "REQUESTED"` and `timezone = "Asia/Kolkata"`, validated against `CrmPlatformSettings.siteVisitMinLeadHours`.
2. Buyer portal displays `"Requested (Awaiting Confirmation)"` until the advertiser explicitly takes action.

## Advertiser Actions (`PATCH /api/broker/site-visits/[visitId]` & Owner `RESPOND_VISIT`)
- `CONFIRM`: Transitions to `CONFIRMED`, records `respondedById` and `respondedAt`, moves lead stage into `SITE_VISIT_SCHEDULED`, emits buyer `Notification` and `NotificationOutboxEvent`.
- `RESCHEDULE`: Moves status to `RESCHEDULED` (or `RESCHEDULE_REQUESTED` from Owner portal) with updated `scheduledAt` and note.
- `COMPLETE`: Marks visit `COMPLETED` and advances lead status to `SITE_VISIT_COMPLETED`.
- `DECLINE`: Marks `DECLINED` with optional note.
- `NO_SHOW`: Marks `NO_SHOW` cleanly.

## Buyer Cancellation (`PATCH /api/buyer/site-visits/[visitId]`)
- Authenticated buyer (`visitorId === actor.userId` or `enquiry.senderId === actor.userId`) may cancel `REQUESTED`, `PENDING_CONFIRMATION`, `CONFIRMED`, `RESCHEDULED`, or `RESCHEDULE_REQUESTED` visits with a mandatory reason (`cancellationReason`).
- Immediately transitions to `CANCELLED`, records `LeadActivity`, and notifies the assigned advertiser/agent.

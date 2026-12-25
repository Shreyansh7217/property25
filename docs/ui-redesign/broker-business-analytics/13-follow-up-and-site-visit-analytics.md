# 13 — Follow-Up and Site Visit Analytics

## 1. Site Visit Progression (`SiteVisitPerformancePanel`)
Implemented in [`src/components/broker/broker-analytics-charts.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-analytics-charts.tsx) consuming real `LeadSiteVisit` aggregates from `getBrokerCrmAnalytics()`:
- **Requested Visits** (`visitsRequested`, Slate Blue bar)
- **Confirmed / Rescheduled** (`visitsConfirmed`, Burgundy Prime bar)
- **Completed Site Visits** (`visitsCompleted`, Emerald Success bar)
- **Header Pill:** Crisp non-wrapping completion badge (`63.6% completed` or `No visits` when `visitsRequested === 0`).

## 2. Overdue Follow-Up Tasks & Closed Lost Summary
- **Overdue Tasks:** Displays real-time count of `PENDING` `LeadFollowUp` records whose `dueAt` timestamp has passed, accented in Amber Warning when `> 0`, paired with inline `MetricInfoPopover("overdueFollowUps")` and direct `Review follow-ups ↗` deep link to `/dashboard/broker/leads`.
- **Closed Lost (`7D/30D/90D`):** Displays exact cohort count (`closedLost`, explicitly noting `"Includes Not Interested"`).
- Deterministic insight engine automatically surfaces a top-priority warning observation card whenever `overdueFollowUps > 0`.

## 3. Confirmed Unsupported SLA Metrics
- **First-Response-Time SLA (minutes/hours to first call/reply):** Not computed or indexed by `/api/broker/crm-analytics`; honestly omitted.
- **Lost-Lead Reason Breakdown:** Current schema stores `CLOSED_LOST` / `NOT_INTERESTED` status counts without an aggregated lost-reason breakdown endpoint; honestly omitted.

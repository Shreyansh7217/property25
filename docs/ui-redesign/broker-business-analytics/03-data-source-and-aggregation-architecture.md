# 03 — Data Source and Aggregation Architecture

## 1. End-to-End Server & Client Data Flow

1. **Server-Side Initial Hydration ([`src/app/dashboard/broker/analytics/page.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/analytics/page.tsx)):**
   - Authenticates actor via `getCurrentActor()` (`redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fanalytics")` if unauthenticated).
   - Enforces broker authorization via `requireVerifiedBrokerOrOnboardingUser(actor)`.
   - Fetches in parallel:
     - `getBrokerAnalyticsOverview(actor, 30)` (Prisma `Property` + `PropertyAnalyticsDaily`)
     - `getBrokerCrmAnalytics(actor, 30)` (Prisma `Lead` + `LeadSiteVisit` + `LeadFollowUp`)
     - `loadOptionalBrokerExpenditureByRange(actor.userId)` (single read-only MongoDB `ListingOrder` query pre-aggregated for `7`, `30`, and `90` days; wrapped safely in `try/catch` so environments without MongoDB degrade gracefully to `null`).
2. **Synchronized Client Range Switching ([`src/components/broker/broker-analytics-view.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-analytics-view.tsx)):**
   - Clicking `7D`, `30D`, `90D`, or `Refresh` dispatches parallel `GET /api/broker/analytics?rangeDays=N` and `GET /api/broker/crm-analytics?days=N` requests with `cache: "no-store"`.
   - Protected by a monotonic sequence counter (`reqSeqRef`) + `AbortController` (`abortRef`) so rapid clicks never overwrite newer responses with stale data.
   - Commercial expenditure switches instantaneously from the pre-aggregated `initialExpenditureByRange[rangeDays]` map without extra network round-trips.
3. **Zero Database or API Contract Mutations:**
   - No Prisma schema changes, no MongoDB schema changes, no new tracking tables, and no changes to `ownerAnalyticsQuerySchema` (`7 | 30 | 90`).

## 2. Timezone & Bucket Boundaries
- Property daily views (`PropertyAnalyticsDaily.date`) are aggregated in UTC daily buckets (`YYYY-MM-DD`).
- CRM follow-up overdue thresholds evaluate `dueAt < now` against real server timestamps (displayed to brokers in IST).
- Razorpay `ListingOrder` expenditure filters by `capturedAt ?? createdAt >= now - rangeDays * 86_400_000`.

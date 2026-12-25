# 31 — Broker Business Analytics Handoff (Prompt 34 Preparation)

**Prepared For:** Super Master Prompt 34/50 — Ultra-Premium Broker Business Analytics, Lead Conversion Funnel, Property Performance, Commercial Expenditure, Existing Revenue & Commission Reports, Interactive Charts, Business Insights & Professional Reporting Workspace.

---

## 1. Audited Analytics Routes & UI Files

| Route | Server Page | Client Component | Current Upgrade Opportunity for Prompt 34 |
|---|---|---|---|
| `/dashboard/broker/analytics` | `src/app/dashboard/broker/analytics/page.tsx` | `src/components/broker/broker-analytics-view.tsx` | Currently uses basic `Card` stack + `text-accent` styling + unrendered `crmData.bySource[]` breakdown. Prime target for executive KPI strip, interactive Recharts/SVG visualizations, CRM funnel visualization, lead source breakdown, top properties performance table, and agent leaderboard. |
| `/dashboard/broker/views` | `src/app/dashboard/broker/views/page.tsx` | Portfolio views view | Align with upgraded analytics primitives and shared `7D / 30D / 90D` controls. |
| `/dashboard/broker/properties/[id]/analytics` | `src/app/dashboard/broker/properties/[id]/analytics/page.tsx` | `src/components/owner/owner-analytics-chart.tsx` (`OwnerPropertyAnalyticsView`) | Preserved per-listing analytics chart; keep backward compatible while refining visual tokens if shared. |

---

## 2. Verified Backend Analytics APIs & Exact Metrics Available

1. **`GET /api/broker/analytics?rangeDays=7|30|90` (`getBrokerAnalyticsOverview()` in `src/modules/broker/service.ts`):**
   - **Date Range Support:** `7`, `30`, `90` days (validated by `ownerAnalyticsQuerySchema`).
   - **Portfolio Totals:** `activeListings`, `viewsTotal`, `uniqueViewsTotal`, `periodViews`, `periodUniqueViews`, `enquiryCount`, `favoriteCount`.
   - **Time-Series Data:** `series: DailyAnalyticsPoint[]` (daily property views/engagement points over the selected window).
   - **Top Performing Properties:** `topProperties[]` (`id`, `slug`, `title`, `referenceCode`, `status`, `viewsTotal`, `uniqueViewsTotal`, `enquiryCount`, `favoriteCount`, `assignedToName`).
   - **Agency Team Breakdown:** `byAgentSummary[]` (`userId`, `fullName`, `assignedCount`, `viewsTotal`).

2. **`GET /api/broker/crm-analytics?days=7|30|90` (`getBrokerCrmAnalytics()` in `src/modules/crm/lead-crm-service.ts`):**
   - **Funnel Summary:** `totalLeads`, `newLeads`, `contactedLeads`, `qualifiedLeads`, `interestedLeads`, `visitsRequested`, `visitsConfirmed`, `visitsCompleted`, `closedWon`, `closedLost`, `overdueFollowUps`, `conversionRatePct` (Lead → Closed Won %), `visitCompletionRatePct` (Requested → Completed %).
   - **Breakdowns:**
     - `byStatus[]`: `{ status, count }` across CRM pipeline stages
     - `bySource[]`: `{ source, count }` (already returned by API, currently **unrendered** in `broker-analytics-view.tsx` — high-value real insight to surface in Prompt 34!)
     - `byAgent[]`: `{ agentId, agentName, totalLeads, closedWon }`

3. **Commercial Expenditure (Optional Server-Scoped Read from MongoDB `ListingOrder`):**
   - Currently `getBrokerAnalyticsOverview()` queries Prisma only and does NOT aggregate MongoDB `ListingOrder` spend.
   - If Prompt 34 displays commercial listing spend on `/dashboard/broker/analytics`, it must strictly query authorized broker `ListingOrder` records (`CAPTURED` vs `REFUNDED` exact `totalPaise`) server-side in `page.tsx` OR link cleanly to `/dashboard/broker/payments` — NEVER estimate spend from listing counts!

---

## 3. Confirmed Unsupported Analytics (DO NOT FABRICATE in Prompt 34)

- **Realized Brokerage Revenue / Commission Ledger:** No deal-value or commission-earned database table exists (NEVER treat property asking prices `Property.price` as realized broker revenue or commission!).
- **Listing Impressions / CTR:** Only real `viewsTotal` and `uniqueViewsTotal` exist (no search-impression counter).
- **Direct Lead-Purchase / Promotion / Membership Expenditure Breakdown:** Not supported in live production (only ₹25 initial listing batches and ₹49 renewals exist).
- **Server-Side Analytics CSV / PDF Export:** Not currently exposed as an API endpoint (check before adding any export CTA).
- **Pre-Existing Test Note:** `tests/broker-agency.test.ts:884` has an unrelated hardcoded seed date (`2026-11-15`) outside the rolling 30-day window — do not break `getBrokerAnalyticsOverview` contract.

---

## 4. Reusable Components Ready for Prompt 34

- `BrokerDashboardShell`, `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `WorkspaceSectionCard` (`src/components/broker/broker-dashboard-primitives.tsx`)
- `OwnerAnalyticsChart` (`src/components/owner/owner-analytics-chart.tsx`)
- `formatInrExactPaise`, `formatCommercialDateIst` (`src/components/broker/broker-commercial-primitives.tsx`)
- `formatPropertyPriceSummary` (`src/components/broker/broker-property-primitives.tsx`)

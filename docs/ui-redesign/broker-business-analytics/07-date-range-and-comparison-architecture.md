# 07 — Date Range and Comparison Architecture

## 1. Server-Supported Reporting Windows
`ownerAnalyticsQuerySchema` ([`src/validations/owner-dashboard.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/validations/owner-dashboard.ts)) strictly validates `rangeDays` against `7 | 30 | 90`. The header segmented group (`role="group" aria-label="Reporting date range"`) exposes exact `7D`, `30D`, and `90D` buttons with `aria-pressed`.

## 2. Cross-Module Synchronization
Switching the active window atomically updates:
- Header active window badge (`Last 7/30/90 Days · through YYYY-MM-DD`)
- `Views (ND)`, `Pipeline Leads (ND)`, and `Lead → Won (ND)` KPI cards
- `Daily Property Traffic Trend` SVG series and accessible Data Table
- `Lead Source Breakdown` donut chart and shares
- `Evidence-Based Activity Observations`
- `Current Pipeline Stage Distribution`, `Site Visit Progression`, `Closed Lost`, and `Agent Lead Conversion`
- `Commercial Listing Expenditure` (`Confirmed Spend`, `₹25 New Listing Packs`, `₹49 Listing Renewals`, `Refunded`)

Meanwhile, point-in-time metrics (`Active Listings`, `Overdue Tasks`) and cumulative listing totals (`Top Performing Properties`) carry explicit scope labels (`Current inventory` / `Cumulative Views`) so brokers immediately see why those figures remain constant across window switches.

## 3. Honest Momentum Comparison (Zero Fake Historical Data)
Because the backend does not expose a prior-period comparison API (e.g., previous 30 days before the selected 30 days) or custom arbitrary date ranges:
- We **do not** fabricate a fake custom date picker or synthetic prior-period deltas.
- When `series.length >= 6`, `computeSeriesHalfComparison()` transparently compares the **second half vs. first half** of the selected window (e.g., last 15 days vs. preceding 15 days in `30D`, or last 3 days vs. preceding 3 days in `7D`) using `calculateSafePercentageChange()`, surfacing exact raw counts in the insight detail (`"Recorded 1,197 views in the last 15 days vs 786 views in the preceding 15 days"`).
- When the earlier half is `0`, percentage delta cleanly resolves to `null` (never `Infinity%`).

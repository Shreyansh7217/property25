# 06 — Analytics Layout Design Specification

## 1. Vertical Information Hierarchy
1. **Analytics Workspace Header (`DashboardPageHeader`):** Eyebrow (`Broker Intelligence · Verified Activity`), live reporting period badge (`Last 30 Days · through YYYY-MM-DD`), synchronized `7D | 30D | 90D` segmented control, `Refresh` button, and `Metric Guide` drawer trigger.
2. **Domain Sub-Tabs (`role="tablist"`):** `Executive Overview` | `Leads & Pipeline` | `Property Performance` | `Commercial Spend`. On mobile, active tabs auto-scroll cleanly into center view (`scrollIntoView({ inline: "center" })`).
3. **Recoverable Alert Strip (`role="alert"`):** Appears above KPIs on transient refresh failure with a one-click `Retry` action while preserving the last verified snapshot underneath.
4. **4-Card Executive KPI Strip:** `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4` — `Views (ND)`, `Pipeline Leads (ND)`, `Lead → Won (ND)`, and `Active Listings (Current inventory)`.
5. **Primary Visualization Band (`xl:grid-cols-12`):**
   - `Executive Overview`: 8-column `Daily Property Traffic Trend` + 4-column `Lead Source Breakdown` (`layout="stacked"` so channel names never truncate).
   - `Property Performance`: Full 12-column `Daily Property Traffic Trend` spanning edge-to-edge.
6. **Evidence-Based Activity Observations (`md:grid-cols-2`):** Up to 4 deterministic cards with verified metric badges and direct operational deep links.
7. **Lead Pipeline, Visits & Conversion Band (`xl:grid-cols-12`):** 7-column `Current Pipeline Stage Distribution` + 5-column `Site Visit Progression`, `Overdue Tasks`, and `Closed Lost`; followed by `Agent Lead Conversion` (full table on `sm+`, compact stacked rows on `<640px`).
8. **Property Performance Rankings (`xl:grid-cols-[minmax(0,1fr)_272px]`):** Top Performing Properties (`md:hidden` mobile card stack + `hidden md:block` desktop table) paired with `Views by Assigned Agent`.
9. **Commercial Listing Expenditure & Revenue Boundary Band:** 4-card confirmed Razorpay spend breakdown (`Confirmed Spend`, `₹25 New Listing Packs`, `₹49 Listing Renewals`, `Refunded`) + explicit `Accounting Scope` disclosure banner.

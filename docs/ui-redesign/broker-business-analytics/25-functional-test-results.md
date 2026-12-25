# 25 — Functional Test Results

## 1. Phase 34 Targeted Suite (`tests/phase34-broker-business-analytics.test.tsx` — `5/5 PASS`)
- **Metric Dictionary & Math (`3/3 PASS`):** Safe deltas, zero-denominator guards, integer-paise commercial expenditure filtering (`CAPTURED`/`REFUNDED` only), deterministic insight rules.
- **UI Rendering & Honesty (`1/1 PASS`):** Renders all 4 executive KPIs, `Current inventory` scope pill on Active Listings, interactive `BrokerTrafficTrendChart` + accessible `Data Table` toggle, `LeadSourceDonutChart`, `CrmPipelineDistributionChart` (explicit current-stage footnote), `SiteVisitPerformancePanel`, `Top Performing Properties` (`4%` ratio rendered cleanly in both mobile card and desktop table), verified Razorpay `Commercial Listing Expenditure`, and explicit `Accounting Scope` revenue boundary banner.
- **Range Synchronization, Error Recovery & Empty States (`1/1 PASS`):** Verifies synchronized `7D / 30D / 90D` switching (updating KPIs, traffic chart, lead cohort, and commercial spend together), `Metric Guide` Sheet drawer opening, recoverable `role="alert"` error banner + `Retry` clearing the error cleanly, and honest empty-account state with `Add New Property` CTA.

## 2. Full Repository Regression Suite (`npm test` — 126 Files)
- **Files:** `124 passed | 1 skipped | 1 pre-existing failed` (`126` total)
- **Tests:** **`916 passed | 3 skipped | 1 pre-existing failed`** (`920` total; **`916 / 917` runnable tests PASS = `99.89%`**)
- **Zero Phase 34 Regressions:** All Phase 29 (`9/9`), Phase 32 (`8/8`), Phase 33 (`8/8`), Phase 34 (`5/5`), `broker-agency-ui`, `listing-payments-database` (`63/63`), and `ui08-production-readiness` suites passed completely.
- **Disclosed Pre-Existing Unrelated Failure (Untouched):** `tests/broker-agency.test.ts:884` (`periodViews` expects `12`, receives `0` because its hardcoded `2026-11-15` seed date is 31 days outside the rolling 30-day window on `2026-12-16`).

## 3. Live Production Build & Security Verification (`next build` + `next start`)
- `npm run typecheck` (`tsc --noEmit -p tsconfig.check.json`): **0 errors**
- `npm run lint` (`eslint src tests --max-warnings=0`): **0 errors, 0 warnings**
- `npm run build` (`Next.js 15.5.29`): **Compiled successfully in `29.3s`, `40/40` static pages**
- Live `next start` security & route guards:
  - `GET /dashboard/broker/analytics` → **`HTTP 307`**
  - `GET /dashboard/broker/views` → **`HTTP 307`**
  - `GET /api/broker/analytics` → **`HTTP 401`**
  - `GET /api/broker/crm-analytics` → **`HTTP 401`**
  - `GET /design-system/showroom/broker-business-analytics` → **`HTTP 404`**

## 4. Playwright Live Browser Interactive Suite (Pass 3 — `7/7 PASS`)
1. `7D range switch` (`aria-pressed="true"` + KPI sync): **PASS**
2. `Interactive traffic chart points rendered` (`30` keyboard-focusable points): **PASS**
3. `Accessible Data Table toggle` (`<table>` visible + toggles back): **PASS**
4. `MetricInfoPopover inline definition` (`[role="dialog"]` visible): **PASS**
5. `Metric Guide Sheet drawer` (`Broker Analytics Metric Dictionary` visible): **PASS**
6. `Recoverable error banner shown` (`role="alert"` visible inside workspace): **PASS**
7. `Retry clears error state cleanly`: **PASS**

# 24 — Metric Accuracy Test Results

All pure analytics math, financial integer-paise aggregation, zero-denominator protection, and deterministic insight traceability are verified in [`tests/phase34-broker-business-analytics.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/phase34-broker-business-analytics.test.tsx).

## 1. Executed Metric Accuracy Suite (`3/3` Pure Math & Domain Tests PASS)
1. **Safe Percentage Change, Percentage-Point Deltas & Zero-Denominator Protection:**
   - `calculateSafePercentageChange(150, 100)` → `+50`
   - `calculateSafePercentageChange(75, 100)` → `-25`
   - `calculateSafePercentageChange(40, 0)` → `null` (strictly prevents `Infinity%` / `NaN%`)
   - `calculatePercentagePointDelta(18.5, 12.0)` → `+6.5`
   - `calculatePropertyEnquiryRatePct(48, 1200)` → `4` (`4%`)
   - `calculatePropertyEnquiryRatePct(5, 0)` → `null` (renders `—` in UI)
   - `computeSeriesHalfComparison(series)` accurately splits even/odd daily buckets (`secondHalf` vs `firstHalf`) and returns `deltaPct: null` when earlier half totals `0`.
2. **Exact Integer-Paise Commercial Expenditure Aggregation (`computeCommercialExpenditureSummary`):**
   - Sums `CAPTURED` `INITIAL` (`₹25` pack) and `RENEWAL` (`₹49` renewal) `totalPaise` inside the active `7D | 30D | 90D` window with zero floating-point drift.
   - Separately tracks `REFUNDED` paise alongside `allTimeCapturedPaise`.
   - Strictly excludes `PENDING`, `FAILED`, `CREATING`, and `CANCELLED` payment attempts from confirmed expenditure.
3. **Traceable Deterministic Business Insights (`buildDeterministicBrokerInsights`):**
   - Verifies overdue follow-up warning prioritization, half-period views momentum observation, top-viewed listing ratio, and primary lead acquisition channel share.
   - Confirms zero fabricated AI claims or empty-account placeholder insights.

## 2. Synthetic Preview Reconciliation Check (Pass 3 Verified)
- In `7D`, `30D`, and `90D` preview presets: `totalLeads === sum(byStatus) === sum(bySource) === sum(byAgent)` (`22`, `64`, `154` respectively), with `conversionRatePct` and `visitCompletionRatePct` matching server formulas to 1 decimal place.

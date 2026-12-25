# 08 — Date Range & Period Comparison Rules

**Sources:** `src/components/owner/owner-analytics-helpers.ts` (`computeSeriesHalfComparison`), `src/components/owner/owner-performance-workspace.tsx`, `src/components/owner/owner-property-analytics-view.tsx`.

## 1. Supported Timeframe Presets (Exact Backend Contract)

| Preset Button | API Parameter | Backend Behavior (`analytics-service.ts`) |
| --- | --- | --- |
| `Last 7 Days` | `?rangeDays=7` | Queries last 7 UTC day buckets in `PropertyAnalyticsDaily` |
| `Last 30 Days` (default) | `?rangeDays=30` | Queries last 30 UTC day buckets in `PropertyAnalyticsDaily` |
| `Last 90 Days` | `?rangeDays=90` | Queries last 90 UTC day buckets in `PropertyAnalyticsDaily` |

Unsupported custom calendar date pickers are NOT faked; only verified backend ranges (`7`, `30`, `90`) are exposed.

## 2. Period Half-Window Comparison Rules

`computeSeriesHalfComparison(series, "viewsCount")` splits the fetched time series into two strictly equal consecutive windows (`halfDays = Math.floor(series.length / 2)`):

1. **Minimum Sample Guard (`series.length < 6`):** Returns `{ available: false }` with `"Not enough daily history for period comparison"` — never extrapolates trends from 1–5 data points.
2. **All-Zero Guard (`earlierSum === 0 && recentSum === 0`):** Displays `"No recorded views across the last Nd"` (`percentDelta: null`).
3. **Zero-Prior Denominator Guard (`earlierSum === 0 && recentSum > 0`):** Never computes `Infinity%` — returns `percentDelta: null` and formats `"+14 in recent 3d (0 in prior 3d)"`.
4. **Standard Valid Comparison (`earlierSum > 0`):** Computes rounded percentage `Math.round(((recentSum - earlierSum) / earlierSum) * 100)` and displays both absolute and relative delta (`"+128 (+129%) vs prior 5d"`).
5. **Verified by Unit Tests:** All 4 edge branches are covered in `tests/phase39-owner-analytics-commercial.test.tsx`.

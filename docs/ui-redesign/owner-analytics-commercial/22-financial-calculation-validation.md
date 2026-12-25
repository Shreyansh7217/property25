# 22 — Financial & Analytics Calculation Validation

**Automated Verification:** `tests/phase39-owner-analytics-commercial.test.tsx`, `tests/listing-payments-rules.test.ts`, `tests/phase23-financial-tools.test.tsx` (preserved).

## 1. Owner Analytics Formula Validation

| Formula / Helper | Test Case Verified | Expected & Verified Output |
| --- | --- | --- |
| `computeOwnerEnquiryRate(12, 400)` | Valid compatible all-time ratio | `{ valid: true, ratePct: 3.0, formatted: "3.0%" }` |
| `computeOwnerEnquiryRate(0, 0)` | Zero denominator protection | `{ valid: false, ratePct: null, formatted: "—" }` (zero `NaN`) |
| `computeSeriesHalfComparison(6 rising pts)` | Equal-window growth (`30` → `60`) | `{ available: true, percentDelta: 100, tone: "positive" }` |
| `computeSeriesHalfComparison(zero prior half)` | Zero earlier window (`0` → `14`) | `{ available: true, percentDelta: null, label: "+14 in recent 3d (0 in prior 3d)" }` (zero `Infinity%`) |
| `computeSeriesHalfComparison(1 pt)` | Insufficient history (`< 6` points) | `{ available: false, percentDelta: null }` |
| `buildOwnerTrafficCsv(series, scope)` | RFC-4180 CSV escaping + zero PII | Contains `Date (UTC),Scope,Total Qualified Views,Unique Daily Visitors` and quoted scope; zero `@`, phone, or buyer strings |

## 2. Commercial Fee & Currency Validation

- **Exact Integer-Paise Formatting (`formatInrExactPaise`):**
  - `9900` → `₹99.00` (`Self Owner Listing (₹99 · 30d)`)
  - `14900` → `₹149.00` (`30-Day Owner Renewal (₹149)`)
  - `24800` → `₹248.00` (exact sum of `9900 + 14900` captured owner orders)
- **Calculator Prefill Integrity:** `buildOwnerToolHref` validates positive finite numeric price before emitting `price=<integer>` (for `BUY`) or `monthlyRent=<integer>` (for `RENT`/`LEASE`), never passing `NaN` or negative figures to Prompt 23 calculators.

# 27 — Functional Regression Results

**Execution Date:** 2026-12-17  
**Commands Verified:** `npm run typecheck`, `npm run lint` (`--max-warnings=0`), `npm run build`, and `npm test` (full 132-file Vitest suite).

## 1. Build, Typecheck & Lint Results

| Check | Command | Exit Code | Result |
| --- | --- | --- | --- |
| TypeScript Verification | `npm run typecheck` (`tsc --noEmit -p tsconfig.check.json`) | `0` | **PASS (0 errors)** |
| ESLint Strict Verification | `npm run lint` (`eslint src tests --max-warnings=0`) | `0` | **PASS (0 errors, 0 warnings)** |
| Production Next.js Build | `npm run build` (`next build`) | `0` | **PASS (40/40 static pages + all dynamic routes compiled cleanly in 44s)** |

## 2. Full Repository Test Suite (`npm test`)

- **Test Files:** **`130 passed`** | `1 failed` (pre-existing unrelated) | `1 skipped` (`132` total)
- **Individual Tests:** **`947 passed`** | `1 failed` (pre-existing unrelated) | `3 skipped` (`951` total)
- **Phase 39 & Directly Related Suites (100% PASS):**
  - `tests/phase39-owner-analytics-commercial.test.tsx`: **9 / 9 PASS**
  - `tests/phase36-owner-dashboard-foundation.test.tsx`: **PASS**
  - `tests/phase37-owner-property-management.test.tsx`: **PASS**
  - `tests/phase38-owner-enquiry-experience.test.tsx`: **PASS**
  - `tests/owner-dashboard-ui.test.tsx`: **PASS**
  - `tests/owner-dashboard.test.ts`: **PASS**
  - `tests/phase33-broker-commercial-workspace.test.tsx`: **8 / 8 PASS** (zero Broker ₹25 regression!)
  - `tests/listing-payments-database.test.ts`: **63 / 63 PASS** (Razorpay idempotency, owner ₹99/₹149 rules, duplicate order prevention!)
  - `tests/listing-payments-rules.test.ts`: **PASS**
  - `tests/phase34-1-broker-upcoming-features.test.tsx`: **PASS** (18 locked Broker OS features untouched!)
  - `tests/ui08-production-readiness.test.tsx`: **7 / 7 PASS** (zero `text-secondary` or design-system violations!)

## 3. Pre-Existing Unrelated Failure Disclosed Honestly

- `tests/broker-agency.test.ts:884` (`Test H, I & J`): expects `analyticsJson.totals.periodViews` to equal `12`, receives `0` because the pre-existing test fixture hardcodes a `2026-11-15` analytics seed date which is >30 days prior to the current date (`2026-12-17`). Left untouched as it is outside Phase 39 owner dashboard scope.

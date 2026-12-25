# 14 — Calculation & Functional Test Results

## Automated Verification Summary (Final Run)

| Verification Suite | Command | Result | Details |
|---|---|---|---|
| Design System & Contrast | `node scripts/design-system/validate-tokens.mjs` | **PASS** | `5/5` locked hexes, `30/30` WCAG 2.2 AA contrast pairs |
| TypeScript Check | `npm run typecheck` | **PASS** | `0` errors (`tsconfig.check.json`) |
| ESLint (`--max-warnings=0`) | `npm run lint` | **PASS** | `0` errors, `0` warnings |
| Production Build | `npm run build` | **PASS** | Clean Next.js `15.5.29` build (`40/40` static + all dynamic routes) |
| Phase 23 Dedicated Suite | `tests/phase23-property-tools.test.tsx` | **PASS (`10/10`)** | All Prompt 23 §50 numerical benchmarks, brand chart colors, `Opening Balance`, precision unit swap, zero-green rental yield, Affordability `/properties` CTA |
| UI-15 Tools Engine & UI Suite | `tests/ui15-financial-tools.test.tsx` | **PASS (`18/18`)** | EMI, amortization, prepayment, down payment, affordability, area, price-per-area, yield, verified stamp duty (MH/KA/DL) + unverified HR, buying cost, loan comparison |
| Legacy Calculator Regression Suites | `tests/website-prompt15-ui.test.tsx` (`6/6`), `tests/ui05-editorial-and-footer.test.tsx` (`8/8`), `tests/phase18-property-information.test.tsx` (`4/4`) | **PASS (`18/18`)** | Zero regressions across existing calculator views, reset/copy actions, and PDP EMI widget |
| Full Repository Suite | `npm test` | **`832 / 833` runnable PASS** | `113/114` runnable files passed (`3` skipped); **only 1 pre-existing unrelated failure disclosed below** |
| Playwright Live E2E & 50-Viewport QA | Final Pass 3 (`http://localhost:3098`) | **PASS (`14/14` interactive, `50/50` viewports)** | `0` console errors, `0` page errors, `0` horizontal overflows |

## Independently Verified Numerical Acceptance Checks (Prompt 23 §50)
- **EMI (`₹50,00,000`, `8.5%`, `20 yrs`):** `₹43,391/month`, `240` months, `Opening Balance` M1 = `₹50,00,000`, `Closing Balance` M240 = `₹0` (**PASS** in Vitest & Playwright).
- **Zero-Interest EMI (`₹12,00,000`, `0%`, `10 yrs`):** `₹10,000/month`, `₹0` total interest, `Closing Balance` = `₹0` (**PASS** in Vitest & Playwright).
- **Rental Yield (`₹80,00,000`, `₹30,000/mo`):** `₹3,60,000` annual rent, `4.5%` gross yield (**PASS** in Vitest & Playwright).
- **Area Conversions:** `900 sq.ft. = 100 sq.yd.`, `1 acre = 43,560 sq.ft.`, `1 hectare = 10,000 sq.m.`, repeated `1200 sq.ft. ↔ 111.4836 sq.m.` swaps maintain exact zero drift (**PASS** in Vitest & Playwright).

## Pre-Existing Unrelated Test Failure (Disclosed Transparently)
- `tests/broker-agency.test.ts:884` (`Test H, I & J`) failed with `expected +0 to be 12` due to a pre-existing hardcoded fixture date (`2026-11-15`) crossing the rolling 30-day analytics cutoff on `2026-12-15`. Completely unrelated to Phase 23; untouched.

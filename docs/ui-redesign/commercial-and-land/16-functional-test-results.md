# 16 — Functional Test Results

## Automated Verification Suite Results (Final Run)

| Verification Gate | Command | Result | Exact Details |
|---|---|---|---|
| Design System & WCAG Contrast | `node scripts/design-system/validate-tokens.mjs` | **PASS** | `5/5` locked palette hexes, `30/30` WCAG AA contrast pairs, `0` Tailwind v4 regressions |
| TypeScript Typecheck | `npm run typecheck` | **PASS** | `0` errors across `tsconfig.check.json` |
| ESLint (`--max-warnings=0`) | `npm run lint` | **PASS** | `0` errors, `0` warnings across `src` and `tests` |
| Production Next.js Build | `npm run build` | **PASS** | Clean production build (`40/40` static pages, all dynamic routes compiled cleanly) |
| Phase 22 Dedicated Suite | `tests/phase22-commercial-and-land.test.tsx` | **PASS (`11/11`)** | Commercial lease/sale pricing, Office/Retail/Warehouse/Plot card specs, Lease breakdown (no EMI), Plot dimensions & CLU/NA disclosure, `LandAreaQuickConverter`, Contextual Quick Links |
| Full Repository Vitest Suite | `npm test` | **`822 / 823` runnable PASS** | `112/113` runnable test files passed (`3` skipped). **1 pre-existing unrelated failure disclosed below** |
| Playwright End-to-End & Responsive QA | Final Pass 3 (`http://localhost:3098`) | **PASS** | `0` console errors, `0` page errors, `30/30` responsive viewports zero overflow, all 4 live interactive checks passed |

## Pre-Existing Unrelated Test Failure (Disclosed Transparently)
- **File:** `tests/broker-agency.test.ts:884` (`Test H, I & J: scopes Broker Leads/Analytics`)
- **Cause:** Pre-existing hardcoded analytics date fixture (`2026-11-15`) fell outside the rolling 30-day window on `2026-12-15` (`expected 12, received 0`). Untouched by Phase 22 (zero modifications to broker agency analytics code).

## Live Interactive Browser Checks (Playwright Pass 3)
1. **`LandAreaQuickConverter` on `/categories/land-plots`:**
   - `43560 SQFT` → `ACRE` = `1 Acre` (**PASS**)
   - `1 ACRE` → `SQYD` = `4,840 sq.yd.` (**PASS**)
   - `1 BIGHA_UP_NCR_PUCCA` → `SQFT` = `27,225 sq.ft.` + visible regional disclaimer banner (**PASS**)
2. **`CategoryQuickFilters` Lease Toggle + Navigation on `/categories/commercial`:**
   - Selected `Lease` → submitted quick filter form → navigated cleanly to `/properties?purpose=lease&category=commercial` (**PASS**)
3. **Contextual Search Quick Links & Copy Integrity:**
   - `/properties?category=commercial`: renders `Office Spaces`, `Retail Shops`, `Showrooms`, `Commercial Plots`, bespoke commercial intro copy, ZERO `2 BHK Apartments` / `3 BHK Homes` leakage (**PASS**)
   - `/properties?category=land-plots`: renders `Residential Plots`, `Commercial Plots`, `Industrial Plots`, `Agricultural Land`, bespoke land intro copy, ZERO `2 BHK Apartments` / `3 BHK Homes` leakage (**PASS**)
4. **Mobile Filter Drawer on `/properties?category=commercial` (`390×844`):**
   - Opened `role="dialog"`, `0px` horizontal overflow, dismissed cleanly via `Escape` (**PASS**)
5. **Residential Regression Verification:**
   - `/properties?category=residential` returned HTTP `200`, `0px` overflow, preserved `2 BHK Apartments` / `3 BHK Homes` quick presets and all 5 live residential listings (**PASS**)
   - `tests/ui03-property-detail.test.tsx`, `tests/phase18-property-information.test.tsx`, `tests/phase19-conversion-experience.test.tsx`, `tests/ui04-discovery-ecosystem.test.tsx`, and `tests/property-results-favorites-admin.test.ts` all passed `100%`.

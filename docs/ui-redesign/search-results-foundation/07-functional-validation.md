# 07 — Functional Validation & Regression Matrix (Phase 11)

## 1. Customer Journeys A–T Verification (Live Production Chromium `http://localhost:3098`)

| Journey | Scenario Tested | Verification Method | Result |
|---|---|---|---|
| **A** | Homepage search to results (`HeroSearch` → `/properties`) | Playwright live click | **PASS** |
| **B** | City / Locality discovery to results (`/` → `/search?intent=buy&city=Bangalore&locality=Panathur`) | Playwright live click | **PASS** |
| **C** | Property category discovery to results (`/` → `/properties?category=...`) | Playwright live click | **PASS** |
| **D** | Change transaction type (`Buy → Rent → Buy`) | Playwright live tab switch + URL sync | **PASS** |
| **E** | Change selected location (`Select City or Region` → Bengaluru) | Playwright live select + URL sync | **PASS** |
| **F** | Apply existing filter (`3 BHK`) | Playwright live sidebar button + active chip | **PASS** |
| **G** | Remove an active filter (`Remove 3 BHK filter`) | Playwright live chip click + URL update | **PASS** |
| **H** | Clear supported filters (`Clear All` sidebar action) | Playwright live click + `city=` cleared | **PASS** |
| **I** | Change sorting (`Price: High to Low` → `sort=price_desc`) | Playwright live Radix Select + URL sync | **PASS** |
| **J** | Navigate pagination (`Page 2` → `page=2` preserving filters/sort) | Playwright route-mocked 25-item feed + Vitest | **PASS** |
| **K** | Open property details (`/properties` → `/property/[slug]`) | Playwright live click | **PASS** |
| **L** | Return to search results (Browser Back preserves `sort=price_desc`) | Playwright `goBack()` | **PASS** |
| **M** | Save & unsave property (Guest redirects to `/login?redirectTo=...`; Auth toggle `POST`/`DELETE` verified) | Playwright guest check + Vitest (`property-results-ui.test.tsx`, `phase11-search-results.test.tsx`) | **PASS** |
| **N** | Navigate property image carousel (`1 / 3` → `2 / 3` via Next button without navigation) | Playwright multi-image fixture + Vitest | **PASS** |
| **O** | Open mobile filters (`390×844` bottom sheet draft → `Apply Filters (1)` → `bhk=3`) | Playwright mobile viewport + Vitest | **PASS** |
| **P** | Handle empty search results (`/properties?purpose=rent&category=residential`) | Playwright live SSR empty feed | **PASS** |
| **Q** | Handle failed requests (HTTP 503 → `ErrorState` + `Retry Search` + `"Results temporarily unavailable"`) | Playwright 503 route mock + Vitest | **PASS** |
| **R** | Refresh filtered search URL (`page.reload()` preserves `city` & `bhk=3` chips) | Playwright live reload | **PASS** |
| **S** | Browser Back and Forward (`popstate` restores sort & filters cleanly) | Playwright `goBack()` + `goForward()` | **PASS** |
| **T** | Open existing enquiry entry (`Contact Advertiser` modal opens; no real enquiry submitted) | Playwright live modal open + Escape dismiss | **PASS** |

*Safety Compliance:* Zero real enquiries submitted, zero OTPs sent, zero payments initiated.

## 2. Automated Verification Suite Results
- **Design System Token & Contrast Validator (`node scripts/design-system/validate-tokens.mjs`):** **PASS** (`5/5` brand hexes exact, `30/30` WCAG 2.2 AA contrast pairs, `0` Tailwind v4 issues).
- **TypeScript (`npm run typecheck`):** **PASS** (`0` errors).
- **ESLint (`npm run lint`):** **PASS** (`0` warnings, `--max-warnings=0`).
- **Vitest Full Suite (`npm test`):** **PASS** — **`102 passed | 1 skipped (103)`** test files, **`764 passed | 3 skipped (767)`** tests (`0` failures; includes `3/3` new Phase 11 unit tests in [phase11-search-results.test.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/phase11-search-results.test.tsx); the single skipped file is pre-existing `tests/mongodb-migration.test.ts`).
- **Production Build (`npm run build`):** **PASS** (`40/40` static pages, `/properties` `30.8 kB` / `261 kB` First Load JS, `/search` `4.55 kB` / `233 kB`, `/` `14.4 kB`, shared JS `103 kB`).
- **Browser Console / Runtime Errors:** `0` console errors, `0` uncaught page errors, `0` broken images across all `10` tested viewports (`320px`–`1920px`).
- **Unavailable Checks:** Hercules MCP / CLI is not installed/configured in this environment.

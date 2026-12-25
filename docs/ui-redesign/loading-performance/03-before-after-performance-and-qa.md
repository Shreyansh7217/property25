# Property25 — Before & After Performance Benchmarks, Visual Evidence & QA Validation

**Phase:** Global Loading System, Instant Navigation Feedback & Performance Optimization
**Test Environment:** Local production Next.js 15.5.29 build (`npm run build && next start` on `http://localhost:3098`) connected to the live remote PostgreSQL database; Chromium headless Playwright (`1440x900` desktop & `390x844` mobile viewports).
**Validation Date:** December 15, 2026

---

## 1. Empirical Before-and-After Performance Comparison

Target property route tested: `/property/lodha-world-towers-worli-mumbai`

| Navigation Scenario | Metric | Before (Phase 15 Baseline) | After (Optimized + Global Loading) | Improvement |
|---|---|---:|---:|---|
| **Normal Broadband: Search → PDP** (hover-prefetched) | `h1ReadyMs` (PDP rendered) | 1,895 ms | **821 ms** | **-1,074 ms (-56.7% faster)** |
| **Normal Broadband: Search → PDP** | Instant visual feedback on click | None (`false`) | **< 16 ms (`true`: bar + card ring + `Loading…`)** | Immediate user feedback |
| **Normal Broadband: Homepage → PDP** | `h1ReadyMs` (PDP rendered) | 1,896 ms | **1,393 ms** | **-503 ms (-26.5% faster)** |
| **Slow 3G Desktop (`400ms` RTT, `500kbps`): Search → PDP** | `h1ReadyMs` (PDP rendered) | 2,137 ms | **1,393 ms** | **-744 ms (-34.8% faster)** |
| **Slow 3G Desktop (`400ms` RTT, `500kbps`)** | Visible loading feedback at 80–250ms | None (`false` at 250ms) | **Visible at 80ms (`true`: Burgundy bar + card pending)** | Eliminated dead click |
| **Slow 3G Mobile (`450ms` RTT, `400kbps`, `390x844`): Search → PDP** | `h1ReadyMs` (PDP rendered) | Not previously measured | **365 ms** (prefetched) / progress bar verified | Mobile instant feedback |
| **Direct PDP Warm Load** | `domContentLoadedMs` | 1,274 ms | **1,052 ms** | **-222 ms (-17.4% faster)** |
| **Direct PDP Warm Load** | Largest Contentful Paint (`LCP`) | — | **652 ms** | Well under 2,500 ms target |
| **Direct PDP Warm Load** | Cumulative Layout Shift (`CLS`) | — | **0.0000** | Zero layout shift |
| **Shared Client JS Bundle** | First Load JS shared by all | 103 kB | **103 kB** | **0 kB overhead** |

---

## 2. Visual Verification Evidence (Desktop & Mobile Loading Screenshots)

All screenshots below were captured against the live production build and visually inspected:

| State Captured | Viewport | File Path | Verified Visual Elements |
|---|---|---|---|
| **Baseline Slow 3G Click (Before)** | Desktop `1440x900` | [baseline-slow3g-click-250ms.png](./screenshots/baseline/baseline-slow3g-click-250ms.png) | Confirms pre-fix failure: zero progress bar and static card 250ms after click. |
| **Instant Click Feedback (After)** | Desktop `1440x900` | [desktop-instant-click-feedback.png](./screenshots/after/desktop-instant-click-feedback.png) | 80ms post-click: `2.5px` Burgundy Prime `#6B0F29` top progress bar, pending ring on clicked card, compact `Loading…` spinner on `View Details`. |
| **Search Results Loading Skeleton (After)** | Desktop `1440x900` | [desktop-search-loading.png](./screenshots/after/desktop-search-loading.png) | Burgundy top progress bar, real mounted `SiteHeader`, warm Ivory `bg-warm/25` canvas, `h-10` search bar, `272px` filter sidebar, horizontal card shimmer skeletons. |
| **Property Details Skeleton — Desktop (After)** | Desktop `1440x900` | [desktop-pdp-skeleton.png](./screenshots/after/desktop-pdp-skeleton.png) | Burgundy top progress bar, real `SiteHeader`, breadcrumb + title/price/badges card, 5-photo mosaic gallery skeleton, 4-metric highlights bar, sticky Contact sidebar skeleton. |
| **Property Details Skeleton — Mobile (After)** | Mobile `390x844` | [mobile-pdp-skeleton.png](./screenshots/after/mobile-pdp-skeleton.png) | Burgundy top progress bar, real mobile header, responsive single-column mobile PDP skeleton with zero horizontal overflow. |

---

## 3. End-to-End Interactive QA & Regression Results

### A. Live Chromium Playwright Verification (8/8 Scenarios Passed)
1. **Related Properties Streaming (`relatedPropertiesStreamed`):** PASS — Primary PDP renders first; Similar Properties stream cleanly into the page via `<Suspense>`.
2. **Similar Property Click & Clear (`similarPropertyClickAndClear`):** PASS — Clicking a Similar Property card triggers `GlobalNavigationProgress`, transitions to the next PDP, and clears the bar cleanly on completion.
3. **Browser Back Navigation (`backToSearchCleared`):** PASS — Browser Back returns cleanly to Search Results and clears any active navigation loader.
4. **Homepage Search Submit Pending (`homepageSearchPending`):** PASS — `HeroSearch` transitions into `Searching…` with spinner and starts the global route progress bar.
5. **Invalid / 404 Property Route (`notFoundClearsLoader`):** PASS — Navigating to a non-existent slug resolves to the Not Found view and clears `GlobalNavigationProgress` (no stuck bar).
6. **Search Filter Loading (`filterLoadingClean`):** PASS — Applying search filters displays inline loading states without layout shift or stuck indicators.
7. **Failed Request Recovery (`failedRequestRecovery`):** PASS — Error boundaries call `completeNavigationProgress()` and display `LoadingErrorState` with `Try Again` and `Browse Properties` links.
8. **Rapid Multi-Click Navigation (`rapidNavigationSettles`):** PASS — Duplicate clicks are guarded, rapid sequential route transitions settle cleanly with **0 console errors** and **0 uncaught page errors**.

### B. Automated Repository Verification Gates
- **Design System Token & WCAG Contrast Validator (`node scripts/design-system/validate-tokens.mjs`):** **PASS** (5/5 locked palette tokens, 30/30 WCAG 2.2 AA contrast pairs, zero Tailwind v4-only syntax).
- **TypeScript Strict Check (`npm run typecheck`):** **PASS** (`0` errors).
- **ESLint (`npm run lint` — `--max-warnings=0`):** **PASS** (`0` errors, `0` warnings).
- **Production Build (`npm run build`):** **PASS** (`40/40` static pages generated; First Load JS shared by all: `103 kB`; `/property/[slug]`: `4.59 kB` route JS / `211 kB` First Load JS).
- **Unit & Component Tests (`vitest`):**
  - New suite `tests/global-loading-system.test.tsx`: **4/4 PASS** (navigation progress start/clear, PDP & search skeletons + `DelayedLoadingBanner`, `LoadingButton` duplicate-click lock + `InlineLoader` + `LoadingErrorState`, `shouldAllowSmartPrefetch` Save-Data/2G checks).
  - Updated suite `tests/property-detail.test.ts`: **6/6 PASS** (verified single-query prioritized related-properties ranking).
  - Regression fix verified in `tests/phase08-property-discovery.test.tsx`: **7/7 PASS** (guest synchronous Save click shows sign-in banner cleanly without spurious spinner or `aria-label` churn; authenticated Save triggers `POST /api/account/saved-properties` with pending state).
  - Full repository suite: **105/106 non-skipped test files (`780/781` non-skipped tests) PASS** (`1` file / `3` tests intentionally skipped by the repository).

---

## 4. Honest Remaining Limitations & Disclosures

1. **Pre-Existing Unrelated Test Failure (`tests/broker-agency.test.ts:884`):**
   - Outside the scope of this public loading/performance phase, `tests/broker-agency.test.ts` (Prompt 12 Broker & Agency Management APIs) hardcodes a fixture timestamp `new Date("2026-11-15T00:00:00Z")` against a `rangeDays=30` filter, which aged past 30 days on `2026-12-15`. Per safety guardrails, this unrelated broker dashboard test was not altered or suppressed; zero regressions were introduced by this phase.
2. **Laboratory Benchmarks vs. Production Field CrUX Metrics:**
   - All latency numbers (`821ms`, `1,393ms`, `652ms` LCP, `0.0000` CLS) were collected in local laboratory Playwright runs connected to the live remote database, not from real-user production field telemetry (CrUX/RUM).
3. **Hercules MCP / CLI Availability:**
   - The `hercules` MCP server and CLI were not available in this session's tool environment; end-to-end browser verification was executed directly via local Chromium Playwright against the live production build (`http://localhost:3098`).
4. **Physical Mobile Device Testing:**
   - Mobile verification was performed on emulated Chromium (`390x844`, Slow 3G `450ms` RTT / `400kbps`). Physical iOS Safari and Android Chrome validation remains recommended prior to production rollout.
5. **Upcoming Prompt 16 Alignment:**
   - `PropertyDetailsSkeleton` matches the current production `/property/[slug]` layout and should be updated alongside any structural layout redesign performed in **Prompt 16/50 — Property Details Page Architecture**.

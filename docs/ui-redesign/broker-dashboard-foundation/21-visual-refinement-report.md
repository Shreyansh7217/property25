# 21 — Visual Refinement Report (3-Pass Visual QA Loop) (Prompt 29 / Phase 7)

## Visual QA Methodology
Every layout, breakpoint, overlay, and state was verified via real Chromium rendering (`playwright`) across 3 structured passes:
- **Pass 1:** Full capture of 19 screenshots across 10 viewports + production guard checks + pixel-level inspection of rendered PNGs.
- **Pass 2:** Concrete production code refinements targeting every visual & UX defect surfaced in Pass 1.
- **Pass 3:** Full re-capture across all 10 viewports & states + visual re-verification confirming `overflows: []`, `brokenImages: []`, `pageErrors: []`, `consoleErrors: []`.

## Pass 1 Findings → Pass 2 Fixes → Pass 3 Verification

| # | Pass 1 Visual Defect Observed | Root Cause | Pass 2 Concrete Fix | Pass 3 Result |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Command Palette displayed double close icon (`× ×`) in top-right (`01-command-palette-open.png`) | Native WebKit `<input type="search">` blue clear `×` rendered beside Radix Dialog `×` | Switched Command Palette & `BrokerFilterBar` search inputs to `type="text" role="searchbox"` | **Resolved** — single crisp close button verified in Pass 3 PNG |
| 2 | Chart header `Full Report` button wrapped onto a second row below `7D 30D 90D` at `1440px` | Unconstrained subtitle pushed flex-wrap controls down | Added `max-w-lg` on chart title/subtitle and `shrink-0` on single-row controls group | **Resolved** — `7D 30D 90D` + `Full Report` align cleanly on one row |
| 3 | Left column ended visibly higher than right column at `1440px`/`1920px`, leaving bottom whitespace | `Pending Tasks & Review Status` was stacked in the already taller 4-col right rail | Moved `Pending Tasks & Review Status` into the primary `8/12` column with a balanced 2-col card grid | **Resolved** — crisp left/right visual symmetry verified at `1440px` |
| 4 | Breadcrumb truncated tightly (`Broker ... > Ov...`) at `1024px` (`tablet/01-overview-1024.png`) | `w-60` search trigger + `"Broker Workspace"` root squeezed narrow `1024px` header | Tuned search trigger to `md:w-44 xl:w-56` and rendered concise `"Broker"` root below `xl` | **Resolved** — `Broker > Overview` reads completely cleanly at `1024px` |
| 5 | Legacy internal copy `"Full public property lead-capture forms arrive in Prompt 13."` appeared in empty CRM card | Legacy default text in `DEFAULT_BROKER_DASHBOARD_CMS_CONFIG` (asserted by existing test `broker-agency.test.ts:991`) | Added render-time `sanitizeCustomerFacingCopy()` in `BrokerOverviewView` without modifying backend default | **Resolved** — clean customer copy verified in Pass 3 PNG + existing test preserved |
| 6 | Mobile `320px` inventory rows felt slightly tight beside `96px` thumbnails + preview thumbnails returned `401` | `w-24` fixed thumb on `320px`; `/images/properties/*` is intentionally auth-gated by `middleware.ts` | Responsive thumb `h-14 w-20 sm:h-16 sm:w-24`; switched dev preview thumbs to unauthenticated `public/images/categories/*` & `hero/*` | **Resolved** — `brokenImages: []`, `consoleErrors: []`, comfortable `320px` rhythm |

# Property25 — Phase 06 Functional & Responsive Validation Report

**Execution Environment:** Next.js `15.5.29` production build (`npm run build` + `npx next start -p 3096`) driven by headless Playwright Chromium + Vitest Testing Library (`npm test`).  
**Note on Hercules:** `hercules` CLI and MCP tools are not installed/registered in this environment; all live browser verification was executed directly in Chromium via Playwright alongside the full Vitest suite.

---

## 1. Automated Gate Summary

| Gate | Command | Result | Exact Measured Output |
|---|---|---|---|
| Design System Tokens & WCAG 2.2 AA Contrast | `node scripts/design-system/validate-tokens.mjs` | **PASS** | 5/5 exact brand hexes, **30/30** WCAG 2.2 AA contrast pairs passing, 0 Tailwind v4 leaks |
| TypeScript Strict Check | `npm run typecheck` | **PASS** | 0 errors (`tsconfig.check.json`) |
| ESLint Strict Check | `npm run lint` | **PASS** | 0 errors, 0 warnings (`--max-warnings=0`) |
| Unit & Integration Test Suite | `npm test` | **PASS** | **99 passed \| 1 skipped (100)** files; **748 passed \| 3 skipped (751)** tests |
| Production Next.js Build | `npm run build` | **PASS** | Compiled in **25.8s**; Shared First Load JS **103 kB** (+0 kB overhead) |

---

## 2. Live 9-Viewport Responsive & Geometric Audit (Chromium)

Every viewport passed with **zero horizontal overflow**, **unclipped logo**, **zero city truncation**, and **zero wrapped navigation labels**:

| Viewport | `scrollWidth <= innerWidth` | Measured Header Height | Logo Unclipped (Width) | City Truncated | Wrapped Nav Items | Page Errors |
|---|---|---|---|---|---|---|
| **320×568** | PASS (`320 / 320`) | `65px` | PASS (`24px` mark) | No | `[]` | `0` |
| **360×800** | PASS (`360 / 360`) | `65px` | PASS (`103px` full) | No | `[]` | `0` |
| **390×844** | PASS (`390 / 390`) | `65px` | PASS (`117px` full) | No | `[]` | `0` |
| **430×932** | PASS (`430 / 430`) | `65px` | PASS (`117px` full) | No (`All India` full) | `[]` | `0` |
| **768×1024** | PASS (`768 / 768`) | `73px` | PASS (`140px` full) | No | `[]` | `0` |
| **1024×768** | PASS (`1024 / 1024`) | `73px` | PASS (`140px` full) | No | `[]` | `0` |
| **1280×800** | PASS (`1280 / 1280`) | `77px` | PASS (`140px` full) | No | `[]` | `0` |
| **1440×900** | PASS (`1440 / 1440`) | `77px` | PASS (`140px` full) | No | `[]` | `0` |
| **1920×1080** | PASS (`1920 / 1920`) | `77px` | PASS (`140px` full) | No | `[]` | `0` |

---

## 3. Live Functional Journeys Verification

| Journey | Action Verified | Observed Production Result | Status |
|---|---|---|---|
| **A — Buy Discovery & Active Indicator** | Click `Buy` in desktop nav (with Pune active) | Navigated to `/search?intent=buy&city=Pune`; `aria-current="page"` applied | **PASS** |
| **B — Rent Discovery & Active Indicator** | Click `Rent` in desktop nav | Navigated to `/search?intent=rent&city=Pune`; `aria-current="page"` applied | **PASS** |
| **C — Commercial Discovery** | Click `Commercial` in desktop nav | Navigated to `/search?intent=commercial&city=Pune`; `aria-current="page"` applied | **PASS** |
| **D — New Projects Discovery** | Click `New Projects` in desktop nav | Navigated to `/search?intent=projects&city=Pune`; `aria-current="page"` applied | **PASS** |
| **E — Location Selector & Reload Persistence** | Open `Global City Selector`, choose `Pune`, reload, open `Buy menu` | URL updated to `/?city=Pune`; trigger shows `Pune` before & after reload; `Apartments & Flats` scoped to `/search?intent=buy&propertyType=APARTMENT&city=Pune`; Pan-India States/UTs & homonym disambiguation covered in `tests/pan-india-locations.test.tsx` | **PASS** |
| **F — Account Access (Guest & Role States)** | Guest Account popover on live server + Broker/Owner/Admin role menus in `tests/navigation.test.tsx` & `tests/public-launch-mode.test.tsx` | Guest links resolve to `/login` (`HTTP 200`) and `/register` (`HTTP 200`) + `/broker/login`; Broker/Owner/Admin authenticated role labels & workspace shortcuts verified via Vitest | **PASS** (Live browser tested guest; authenticated cookie roles verified in Vitest) |
| **G — Saved Properties Control** | Verified in `tests/navigation.test.tsx` | Zero fetch on mount; fetches `/api/account/saved-properties` only on open; renders live & unavailable listings cleanly | **PASS** (Vitest) |
| **H — Post Property Conversion CTA** | Click `Post Property` from header | Navigated cleanly to `/post-property` | **PASS** |
| **I — Explore Tool Navigation** | Open `Explore` mega menu -> click `Home Loan EMI & Prepayment` | Navigated cleanly to `/resources/emi-calculator` | **PASS** |
| **J — Sticky Scroll & Keyboard Accessibility** | Scroll 620px; open `Buy menu` & press `Escape` | `header[data-scrolled="true"]` toggled; `Escape` closed menu and returned focus directly to `Buy menu` button | **PASS** |
| **K — Mobile Drawer Nested Category & Scroll Lock** | 390px: open drawer -> expand `Buy categories` -> click `Apartments & Flats` + test `Escape` | Navigated to `/search?intent=buy&propertyType=APARTMENT`; drawer closed automatically; `document.body.style.overflow !== "hidden"` restored; `Escape` dismissed cleanly | **PASS** |
| **L — Browser Back / Forward** | `goBack()` from Commercial -> Rent -> `goForward()` back to Commercial | URL and header active indicator stayed synchronized | **PASS** |

---

## 4. Honest Pre-Existing Console / Runtime Notes Observed During Live Run
1. `POST /api/monitoring/vitals` returned `403` when Playwright visited `http://127.0.0.1:3096` (pre-existing origin/CSRF check expecting `localhost` origin; unrelated to header code).
2. One `Minified React error #418` hydration warning appeared during the subpage walkthrough (not on any of the 9 homepage viewport loads, which had `0` page errors) — pre-existing on one of the downstream subpages and outside Prompt 06 header scope.
3. Live authenticated cookie walkthrough across buyer/owner/broker/admin sessions was not run in Chromium because local test user credentials are not seeded for unattended login; all authenticated role states (`Broker`, `Owner`, `Admin`, `SavedPropertiesControl`) are verified deterministically in `tests/navigation.test.tsx` and `tests/public-launch-mode.test.tsx`.

# Property25 — Phase 07 Functional Validation Report

**Verification Environment:** Production Next.js `15.5.29` build (`npm run build` + `npx next start -p 3097`), Playwright headless Chromium across 10 viewports (`320px–1920px`), plus Vitest Testing Library (`npm test`).  
**Hercules Status:** `hercules` CLI and MCP tools are not installed/registered in this environment; all end-to-end UI journeys were executed in live Chromium via Playwright alongside Vitest.

---

## 1. Automated Gate Matrix

| Gate | Command | Status | Exact Result |
|---|---|---|---|
| Brand Palette & WCAG 2.2 AA Contrast | `node scripts/design-system/validate-tokens.mjs` | **PASS** | 5/5 locked hexes; **30/30** WCAG 2.2 AA pairs passing; 0 Tailwind v4 leaks |
| TypeScript | `npm run typecheck` | **PASS** | 0 errors |
| ESLint | `npm run lint` | **PASS** | 0 errors, 0 warnings (`--max-warnings=0`) |
| Unit & Integration Tests | `npm test` | **PASS** | **99 passed \| 1 skipped (100)** files; **749 passed \| 3 skipped (752)** tests |
| Production Build | `npm run build` | **PASS** | Compiled in **26.4s**; `/` `10.1 kB`, First Load JS `230 kB`, shared JS `103 kB` |

---

## 2. Live 10-Viewport Responsive Audit (Chromium)

| Viewport | Overflow (`scrollWidth > innerWidth`) | Hero Height | Search CTA Above Fold (`bottom <= h`) | Budget Truncation | Page Errors |
|---|---|---|---|---|---|
| **320×568** | `false` | `609px` | **PASS** (`562px <= 568px`) | `false` | `0` |
| **360×800** | `false` | `609px` | **PASS** (`562px <= 800px`) | `false` | `0` |
| **390×844** | `false` | `660px` | **PASS** (`613px <= 844px`) | `false` | `0` |
| **430×932** | `false` | `650px` | **PASS** (`603px <= 932px`) | `false` | `0` |
| **768×1024** | `false` | `1215px` | **PASS** (`863px <= 1024px`) | `false` | `0` |
| **820×1180** | `false` | `1173px` | **PASS** (`821px <= 1180px`) | `false` | `0` |
| **1024×768** | `false` | `811px` | **PASS** (`524px <= 768px`) | `false` | `0` |
| **1280×800** | `false` | `782px` | **PASS** (`537px <= 800px`) | `false` | `0` |
| **1440×900** | `false` | `700px` | **PASS** (`537px <= 900px`) | `false` | `0` |
| **1920×1080** | `false` | `700px` | **PASS** (`537px <= 1080px`) | `false` | `0` |

---

## 3. Functional Test Matrix (Journeys A–L — Live Chromium)

| Journey | Verified Flow | Observed Result | Status |
|---|---|---|---|
| **A — Buy + Location** | Buy tab + keyboard-selected `Pune` + submit | Routed to `/properties?purpose=buy&category=residential&type=apartment&city=Pune&minPrice=25000000&maxPrice=50000000&bhk=3` (`259ms`) | **PASS** |
| **B — Rent Search** | Switch to `Rent`, verify rental state, submit | Routed to `/properties?purpose=rent&category=residential` | **PASS** |
| **C — Property Type Filter** | Select `Residential Apartment` + `3 BHK` | Serialized `type=apartment&bhk=3` cleanly | **PASS** |
| **D — Budget Range & Validation** | Set `From ₹2.5 Crore` > `Up to ₹50 Lakh`, submit; fix to `Up to ₹5 Crore` | Alert displayed: *"Maximum budget must be greater than or equal to minimum budget."* Fixed range serialized `minPrice=25000000&maxPrice=50000000` | **PASS** |
| **E — Transaction Switching** | Switch Buy → Rent → Plots / Land | BHK removed cleanly on `Plots / Land`; sale-only Status & Plot chips hidden on `Rent` | **PASS** |
| **F — Keyboard Autocomplete** | Type `Pune`, `ArrowDown` + `Enter` | Live grouped `[role="listbox"]` appeared unclipped; selected `Pune` cleanly | **PASS** |
| **G — Empty Location Broad Search** | Submit `Rent` without typing locality | Broad rental search succeeded cleanly without false blocking | **PASS** |
| **H — Location API Error Handling** | Intercept `/api/locations/suggest` with HTTP `500` | Displayed `Quick Markets (Offline)` safely with local fallback and zero uncaught errors | **PASS** |
| **I — Advanced Filters Entry** | Click `Advanced Filters` with `Pune` active | Navigated cleanly to `/properties?purpose=buy&category=residential&city=Pune` | **PASS** |
| **J — Mobile Complete Search** | 390px: select `Rent` → open Mobile Search Sheet → submit | Navigated to `/properties?purpose=rent&category=residential`; sheet closed; `body.style.overflow !== "hidden"` restored | **PASS** |
| **K — Header City Sync** | Choose `Pune` in header `Global City Selector` | URL updated to `/?city=Pune`; Hero `Select City` synced automatically to `Pune` | **PASS** |
| **L — Browser Back / Forward** | `goBack()` from `/properties` → `/` → `goForward()` → `/properties` | Route and search interface recovered cleanly with zero errors | **PASS** |

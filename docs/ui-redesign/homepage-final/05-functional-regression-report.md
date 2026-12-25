# 05 — Functional Regression & Customer Journey Report (Phase 10)

## 1. Customer Journeys A–T Verification Matrix
All interactive browser checks executed against the live production build (`npx next start -p 3098`) with `POST /api/launch-waitlist` safely intercepted in Playwright so **zero fake leads** were written to MongoDB and **zero payments** were initiated:

| Journey | Scenario | Result | Evidence |
|---|---|---|---|
| **A** | Homepage -> Property Search Results | **PASS** | `/properties` HTTP `200` |
| **B** | Select `Rent` transaction tab & submit search | **PASS** | Navigated to `/properties?purpose=rent&category=residential` (HTTP `200`) |
| **C** | Hero location autocomplete input & dropdown | **PASS** | Dropdown renders & handles empty/matching directory queries cleanly (`search-suggestions-1440.png`) |
| **D** | Open featured property detail page | **PASS** | `/property/dlf-the-camellias-sector-42-golf-course-road-gurgaon` HTTP `200` |
| **E** | Wishlist toggle (guest prompt + auth API) | **PASS** | Guest click shows Sign-In prompt without faking saved state (`aria-pressed="false"`); authenticated `POST /api/account/saved-properties` verified in Vitest |
| **F** | Property image carousel prev/next/keyboard | **PASS** | Verified in live Chromium on 3-photo fixture (`1/3 -> 2/3 -> 3/3 -> 2/3`) + Vitest (`phase08-property-discovery.test.tsx`); single-image cards cleanly omit `1/1` |
| **G** | Projects destination & honest omission | **PASS** | `/projects` HTTP `200`; homepage omits empty projects block when DB has `0` published projects |
| **H** | Property category exploration | **PASS** | `/properties?category=residential` HTTP `200` |
| **I** | City discovery destination | **PASS** | `/cities/bengaluru` HTTP `200` (with alias-normalized `2 Active Listings`) |
| **J** | Locality discovery destination | **PASS** | `/search?intent=buy&city=Bangalore&locality=Panathur` HTTP `200` |
| **K** | Property posting workflow | **PASS** | `/post-property` HTTP `200` |
| **L** | Broker onboarding workflow | **PASS** | `/broker/onboarding` HTTP `200` |
| **M** | Owner registration workflow | **PASS** | `/register?accountType=OWNER` HTTP `200` |
| **N** | Open & dismiss ₹25 offer | **PASS** | Opens via `#broker-promotional-offer`, closes cleanly via `Maybe Later` (`promo-popup-offer-1440.png`), strict show-once auto-display verified in Vitest |
| **O** | Validate ₹25 registration fields | **PASS** | Invalid phone triggers accessible `role="alert"` (`"Enter a valid 10-digit Indian mobile number."`) |
| **P** | Consent & safe confirmed submission | **PASS** | Consent unchecked by default with Privacy Policy + Terms links; safe intercepted submit renders `"Your Interest Is Registered"` with zero DB writes (`promo-popup-confirmed-1440.png`) |
| **Q** | All 4 property calculators | **PASS** | EMI, Affordability, Area Converter, Rental Yield all return HTTP `200` |
| **R** | Authentication entry | **PASS** | `/login` HTTP `200` |
| **S** | Mobile 390px navigation drawer | **PASS** | Hamburger button opens full drawer (`mobile-navigation-drawer-390.png`) & closes via `Escape` |
| **T** | Footer destinations | **PASS** | `/cities/delhi`, `/privacy-policy`, `/terms-and-conditions`, `/contact` all return HTTP `200` |

## 2. Automated Suite Validation
- **Token & Contrast Validator:** `node scripts/design-system/validate-tokens.mjs` — **PASS (30/30)**
- **TypeScript (`tsc --noEmit`):** **PASS (0 errors)**
- **ESLint (`--max-warnings=0`):** **PASS (0 warnings)**
- **Vitest Full Suite (`npm test`):** **PASS — `101 passed | 1 skipped (102)` test files, `761 passed | 3 skipped (764)` tests** (0 failures; 1 pre-existing skipped live-DB test file when isolated env flags apply)
- **Production Build (`npm run build`):** **PASS** (compiled cleanly, `/` `14.4 kB`, shared JS `103 kB`)

## 3. Unavailable Checks (Honestly Recorded)
- **Hercules CLI / MCP (`hercules_run` / `hercules_explore`):** Not installed or registered in this environment; equivalent browser E2E verification executed with Playwright Chromium + Vitest Testing Library.

# 12 — Complete Functional Test Results Matrix (A–AJ)

**Phase:** Super Master Prompt 18/50

---

## 1. Automated Verification Gate Summary

| Verification Gate | Result | Exact Evidence |
|---|---|---|
| **Design Token & WCAG Validator** (`node scripts/design-system/validate-tokens.mjs`) | **PASS** | 5/5 brand tokens verified; **30/30 WCAG 2.2 AA contrast pairs** passed. |
| **TypeScript Static Check** (`npm run typecheck`) | **PASS** | `0` errors. |
| **ESLint Strict Check** (`npm run lint -- --max-warnings=0`) | **PASS** | `0` errors, `0` warnings. |
| **Production Build** (`npm run build`) | **PASS** | `40/40` static pages; shared First Load JS unchanged at **`103 kB`**. |
| **Phase 18 Dedicated Suite** (`tests/phase18-property-information.test.tsx`) | **PASS (`4/4`)** | Covers grouped specs, area-basis clarity, Read more/Show less, 12-amenity `AllAmenitiesDialog`, distinct amenity icons (`PARK` vs `EV_CHARGING`), project & developer links, RERA disclosure, nearby POI category filter + error `Retry`, truthful locality insights, inline EMI math (including `0%` rate & invalid boundary alert), and Plot/Rental adaptation. |
| **All 5 Property Detail Suites** (`phase18`, `phase17`, `phase16`, `property-detail-ui`, `ui03-property-detail`) | **PASS (`22/22`)** | `0` regressions across all previous detail page features, privacy gates, media viewers, wishlist, share, report listing, and contact modals. |
| **Full Repository Test Suite** (`npm test`) | **`108 / 109` non-skipped files PASS (`793 / 794` non-skipped tests PASS)** | `1` file (`3` tests) intentionally skipped. **`0` new regressions**; sole unrelated failure is pre-existing date-window test `tests/broker-agency.test.ts:884` (`2026-11-15` crossed 30-day window on `2026-12-15`). |

---

## 2. Section 59 Functional Journey Matrix (A–AJ)

| Code | Scenario | Verification Method | Status |
|---|---|---|---|
| **A** | Open residential property (`Lodha World Towers` + Demo Apartment) | Live Playwright + Vitest | **PASS** |
| **B** | Open rental property (deposit, monthly rent, Rental Yield CTA, inline EMI hidden) | `tests/phase18-property-information.test.tsx` + `phase16` | **PASS** |
| **C** | Open commercial property (`Washrooms`, `Workstations`, `Private Cabins`, zero Bedrooms) | Playwright (`desktop-demo-commercial-specs.png`) + Vitest | **PASS** |
| **D** | Open plot listing (Plot Area, acre conversion, Front Road Width, zero apartment fields) | `tests/phase18-property-information.test.tsx` + `phase16` | **PASS** |
| **E** | Category-specific specifications accuracy | Live Playwright + Vitest | **PASS** |
| **F** | Property area formatting (`Carpet`, `Built-up`, `Super Built-up`, `Plot`, exact `sq.yd.`/`sq.m.`/`acres`) | Playwright (`desktop-live-overview-emi.png`) + Vitest | **PASS** |
| **G** | Price-per-area basis accuracy (`Carpet basis`, `Built-up basis`, `Super Built-up basis`) | Playwright + Vitest | **PASS** |
| **H–I** | Expand (`Read more`) and collapse (`Show less`) long property description | `tests/phase18-property-information.test.tsx` | **PASS** |
| **J–L** | Verify distinct amenity icons, open `AllAmenitiesDialog` (`View all 12 amenities`), close via Close/Escape | Playwright (`desktop-demo-amenities.png`, `mobile-demo-amenities.png`) + Vitest | **PASS** |
| **M–N** | Verify project overview & `/projects/[slug]` details link | `tests/phase18-property-information.test.tsx` *(0 live DB projects currently seeded)* | **PASS (Component/Integration)** |
| **O** | Verify developer identity & `/developers/[slug]` profile link | `tests/phase18-property-information.test.tsx` *(0 live DB builder orgs currently seeded)* | **PASS (Component/Integration)** |
| **P** | Regulatory RERA disclosure distinguishes `Advertiser Supplied` vs `Identifier Reviewed on Platform` | `tests/phase18-property-information.test.tsx` | **PASS** |
| **Q–R** | Load privacy-safe map when coordinates exist; handle privacy-gated / missing coordinates cleanly | Playwright (`desktop-live-location-locality.png`) + existing map tests | **PASS** |
| **S–U** | Filter nearby facility categories, verify `kind: "poi"` marker sync & explicit `Straight-line` distance labels | `tests/phase18-property-information.test.tsx` *(no external POI key configured in local env)* | **PASS (Component/Integration)** |
| **V** | Handle nearby/map provider failure with `Retry` recovery | `tests/phase18-property-information.test.tsx` + `LeafletMapCanvas` tile retry | **PASS** |
| **W–X** | Truthful locality information & `sampleCount >= 2` asking-rate median guard | Playwright (`desktop-live-location-locality.png`) + Vitest | **PASS** |
| **Y–AA** | Modify inline EMI calculator inputs, verify `8.5%` & exact `0%` math, handle invalid rate `55%` without `NaN` | Live Playwright (`₹10,30,974` → `₹9,90,000` in `29 ms`, alert shown, reset restored) + Vitest | **PASS** |
| **AB** | Open existing Property25 tools (EMI, Buying Cost, Down Payment, Area Converter, Rental Yield, Compare) | Verified prefilled links in Playwright + `ui03-property-detail` + `phase16` | **PASS** |
| **AC–AE** | Similar properties navigation, immediate progress feedback, and Suspense / section loading states | Playwright (`desktop-live-similar.png`) + `PropertyMapLoadingState` + `NearbyFacilitiesSection` skeleton | **PASS** |
| **AF–AH** | Mobile section navigation (`Details`, `Amenities`, `Location`), keyboard focus, reduced-motion compliance | Playwright (`scrollSpy: Details / Location`) + Vitest | **PASS** |
| **AI–AJ** | Missing optional sections omitted cleanly; existing enquiry/contact/wishlist/report workflows preserved | Full 5-suite PDP regression pass (`22/22` tests) | **PASS** |

---

## 3. Unsupported Live Data & Environment Disclosures

1. **Seeded Live DB Content:** Live DB currently contains `5` active residential listings with `0` linked projects, `0` developer org records, `0` listing amenities, `0` historical price snapshots, and no configured `GOOGLE_PLACES_API_KEY`. Live pages faithfully omit empty optional sections (`Project`, `Amenities`, `Price History`) and display honest unconfigured/sample-size notes rather than fabricating data; every rich state (`Project`, `Developer`, `12` categorized amenities, `NearbyFacilitiesSection` category filtering & retry, `LocalityInformationSection` sufficient sample) is deterministically verified in `tests/phase18-property-information.test.tsx`.
2. **Pre-Existing Unrelated Test Failure:** `tests/broker-agency.test.ts:884` is outside Phase 18 scope and untouched.
3. **Playwright Navigation Lifecycle Note:** During the automated 10-viewport rapid navigation sweep (`qa-report.json`), `consoleErrors` was `0`, and `mobile` / `demo` contexts recorded `0` `pageErrors`; the desktop `setViewportSize` rapid loop logged one React `#418` hydration warning when navigating rapidly during Suspense streaming.
4. **Testing Tooling:** The `hercules` MCP server is not registered in this runtime; end-to-end verification was executed via live headless Chromium Playwright against the local production build plus Vitest automated suites.

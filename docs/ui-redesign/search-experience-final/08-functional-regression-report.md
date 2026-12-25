# Phase 15 — Functional Regression & End-to-End Customer Journey Report

**Environment:** Live Next.js 15 Production Build (`http://localhost:3098`)  
**Tooling:** Playwright Chromium (`phase15-final-verification.mjs`) + Vitest / React Testing Library.  
*Honest Disclosure:* Hercules MCP/CLI is not installed in this environment; all end-to-end journeys, responsive matrix checks, and automated DOM audits were executed via Playwright Chromium and Vitest without triggering real customer enquiries or payments.

---

## 1. All 10 End-to-End Customer Journeys (`A–J` — Section 55) — 10 / 10 PASSED

| Journey | Scenario Verified Live | Result |
|---|---|---|
| **Journey A** | Homepage (`/`) → Search Properties → `/properties` → Apply `3 BHK` filter → Open property PDP (`/property/[slug]`) | **PASS** |
| **Journey B** | `/properties?pageSize=2` → Autocomplete (`"Mum"`) → Sort `Price: High to Low` → Next (`page=2&pageSize=2`) → Scroll → Open PDP → Browser Back restores URL & scroll position | **PASS** |
| **Journey C** | Mobile Homepage (`390×844`) → Mobile search sheet → Search → `/properties` → Mobile Search Overlay → Mobile Filter Drawer (`3 BHK` + `Apply`) → Mobile Sort Sheet (`Price: High to Low`) → Open PDP | **PASS** |
| **Journey D** | Save property heart action → Verifies auth-protected redirect/shortlist state cleanly with zero console errors | **PASS** |
| **Journey E** | Click `Contact Advertiser` → Verifies enquiry dialog opens with genuine fields and closes cleanly via `Escape` (zero real enquiries submitted) | **PASS** |
| **Journey F** | Switch `List` → `Grid` → `List` with active `bhk=3&sort=price_desc` → Syncs `?view=grid`, preserves context, and fires **`0` redundant `/api/search/properties` requests** | **PASS** |
| **Journey G** | Open Map View → Live DB honestly shows `"Interactive Map View Is Currently Unavailable"` + `"Return to Property Listings"`; geocoded API contract verification renders Leaflet split view & marker click → `PropertyMapPreview` | **PASS** |
| **Journey H** | Zero-match query (`5+ BHK`, `minPrice=50Cr`) → Renders honest Empty State → `Clear Filters` restores all `5 properties found` | **PASS** |
| **Journey I** | Simulated `HTTP 503` failure → Renders `ErrorState` with `Retry Search` → Clicking retry recovers live `5 properties found` | **PASS** |
| **Journey J** | Open shared URL `/properties?purpose=buy&category=residential&bhk=3&sort=price_desc&view=grid&pageSize=2` → Restores exact Grid view, `3 BHK`, `Price: High to Low`, `pageSize=2`, and `2 properties found` | **PASS** |

---

## 2. 10-Viewport Responsive Matrix (`1920px` → `320px`) — 10 / 10 PASSED (`0px` Overflow)

| Viewport | Dimensions | Overflow | Header | Baseline `firstCardTop` | Final `firstCardTop` | First-Viewport Gain |
|---|---|---|---|---|---|---|
| `desktop-1920` | 1920 × 1080 | **0px** | 77px | 386px | **356px** | **+30px** |
| `desktop-1440` | 1440 × 900 | **0px** | 77px | 386px | **356px** | **+30px** |
| `desktop-1280` | 1280 × 800 | **0px** | 77px | 386px | **356px** | **+30px** |
| `tablet-1024` | 1024 × 768 | **0px** | 73px | 503px | **373px** | **+130px** |
| `tablet-820` | 820 × 1180 | **0px** | 73px | 578px | **469px** | **+109px** |
| `tablet-768` | 768 × 1024 | **0px** | 73px | 578px | **469px** | **+109px** |
| `mobile-430` | 430 × 932 | **0px** | 65px | 431px | **360px** | **+71px** |
| `mobile-390` | 390 × 844 | **0px** | 65px | 431px | **360px** | **+71px** |
| `mobile-360` | 360 × 800 | **0px** | 65px | 431px | **360px** | **+71px** |
| `mobile-320` | 320 × 640 | **0px** | 65px | 431px | **360px** | **+71px** |

- **Console Errors:** `0` | **Page Errors:** `0`
- **Real-Device Note:** Tested in Chromium headless device emulation; physical iOS Safari / Android Chrome gesture validation remains recommended during final staging QA.

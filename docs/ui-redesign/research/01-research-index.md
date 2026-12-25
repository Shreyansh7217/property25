# 01 — Property25 Research Index & Evidence Registry

**Program:** Property25 UI Transformation — Phase 01 of 50 (Deep Competitor Intelligence, Product Design Research, Market Benchmarking & UI Transformation Strategy)  
**Research Date:** 2026-12-13  
**Existing Deployed Reference:** `https://property25-new-476a7f.vercel.app/`  
**Workspace Root:** `/Users/sumitthakur/Desktop/99 Acres Replica`

---

## 1. Research Objectives & Scope Boundaries

This research foundation eliminates design guesswork before any production component is modified across Phases 02–50.

- **Redesign Priority Order (Strictly Enforced):**
  1. Public-facing customer website (first)
  2. Broker dashboard (second)
  3. Property owner dashboard (third)
  4. Super admin dashboard (fourth)
  5. Cross-platform integration & production QA (final)
- **Approved Brand Palette (Locked — No Alternative Brand Colors):**
  - **Burgundy Prime** `#6B0F29` (~40% brand emphasis role: primary CTAs, selected states, key accents)
  - **Slate Blue** `#2F4A64` (~25% role: secondary actions, supporting icons, supporting surfaces, info badges)
  - **Soft Gray** `#D5D9DD` (~15% role: borders, dividers, subtle neutral surfaces)
  - **Ivory Creme** `#F8F4EA` (~15% role: warm backgrounds, editorial surfaces, supporting sections)
  - **Deep Slate** `#1E2936` (~5% role: primary typography, high-contrast figures, dark authority surfaces)
  - Functional whites (`#FFFFFF`), neutral tints (`#F4F5F7`), and WCAG-AA semantic states (`#18794E` success, `#935500` warning, `#B42318` destructive) are permitted strictly for functional interface needs.
- **Phase 01 Execution Boundary:** No production routes, components, backend logic, database schemas, authentication/authorization flows, dependencies, or existing uncommitted user work were altered. Only isolated research documents, reference screenshots, and static HTML/CSS concept previews under `docs/ui-redesign/research/` were created.

---

## 2. Environment & Tooling Verification

| Capability | Status | Details |
|---|---|---|
| Repository Inspection | Available | Next.js `15.5.29`, React `19.0.0`, Tailwind CSS `3.4.17`, TypeScript `5.7.3`, Mongoose `9.12.3`, Radix UI primitives, Leaflet `1.9.4` + Supercluster |
| Uncommitted User Work | Preserved | Existing working-tree modifications across branding, pages, APIs, and `docs/ui-redesign/` left completely untouched |
| Browser Automation | Available | Local `@playwright/test` `1.65.1` + Chromium headless shell (`chromium-1255`) |
| Live Property25 Deployment | Accessible (HTTP 200) | `https://property25-new-476a7f.vercel.app/` audited live across 7 viewports + 11 public routes (currently running in `PUBLIC_WAITLIST_MODE=true`) |
| External Web Access | Partial (WAF-limited) | 16 of 27 competitor homepages + 7 subpages visually captured; 11 competitor sites blocked by WAF/CAPTCHA (never bypassed; recorded honestly) |
| UI Library Verification | Available | 25 of 29 UI library & design reference URLs responded HTTP 200/202; 4 design galleries blocked by Cloudflare/403 |

---

## 3. Master Reference Inventory & Actual Research Status

### 3.1 Indian Competitor Platforms (14 Total: 9 Visually Captured, 5 Blocked/Error)

| Platform | URL | Priority | Visual Capture Status | Screens Captured | Evidence Method |
|---|---|---|---|---|---|
| **Magicbricks** | https://www.magicbricks.com/ | Tier 1 | **VISUALLY CAPTURED** | Home (1440×900, 390×844), Search Results (1440×900, 390×844) | Live browser screenshot + DOM/CSS telemetry |
| **Housing.com** | https://housing.com/ | Tier 1 | **BLOCKED** (HTTP 406 "Security Alert") | None | Secondary public UX documentation only (non-visual) |
| **99acres** | https://www.99acres.com/ | Tier 1 | **BLOCKED** (HTTP 403 Akamai "Access Denied") | None | Secondary public UX documentation only (non-visual) |
| **Square Yards** | https://www.squareyards.com/ | Tier 1 | **BLOCKED** (HTTP 403 "Access Denied") | None | Secondary public UX documentation only (non-visual) |
| **NoBroker** | https://www.nobroker.in/ | Tier 2 | **VISUALLY CAPTURED** | Home (1440×900, 390×844), Search Results (1440×900), Property Detail (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **PropTiger** | https://www.proptiger.com/ | Tier 2 | **VISUALLY CAPTURED** | Home (1440×900, 390×844); `/bangalore/all-projects` returned HTTP 404 | Live browser screenshot + DOM/CSS telemetry |
| **1acre** | https://www.1acre.in/ | Tier 2 | **VISUALLY CAPTURED** | Home (1440×900, 390×844), Interactive Map `/map` (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Makaan** | https://www.makaan.com/ | Tier 3 | **BLOCKED** (HTTP 406 "Security Alert") | None | Access limitation recorded |
| **CommonFloor** | https://www.commonfloor.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900; city-select modal active on load) | Live browser screenshot + DOM/CSS telemetry |
| **IndiaProperty** | https://www.indiaproperty.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900; city-select modal active on load) | Live browser screenshot + DOM/CSS telemetry |
| **OLX** | https://www.olx.in/ | Tier 3 | **ERROR** (`ERR_HTTP2_PROTOCOL_ERROR`) | None | Access limitation recorded |
| **Quikr** | https://www.quikr.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Sulekha** | https://www.sulekha.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Ghar** | https://www.ghar.tv/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |

### 3.2 International Real Estate Platforms (13 Total: 7 Visually Captured, 6 Blocked)

| Platform | URL | Priority | Visual Capture Status | Screens Captured | Evidence Method |
|---|---|---|---|---|---|
| **Property Finder** | https://www.propertyfinder.ae/ | Tier 1 | **VISUALLY CAPTURED** | Home (1440×900, 390×844), Buy Search (1440×900, 390×844), New Projects (1440×900), Property Detail (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Airbnb** | https://www.airbnb.com/ | Tier 1 | **VISUALLY CAPTURED** | Home (1440×900, 390×844) | Live browser screenshot + DOM/CSS telemetry |
| **Bayut** | https://www.bayut.com/ | Tier 1 | **BLOCKED** (HTTP 503 "Security check") | None | Secondary public UX documentation only (non-visual) |
| **Zillow** | https://www.zillow.com/ | Tier 1 | **BLOCKED** (HTTP 403 PerimeterX/Access Denied) | None | Secondary public UX documentation only (non-visual) |
| **Compass** | https://www.compass.com/ | Tier 2 | **VISUALLY CAPTURED** | Home (1440×900, 390×844 incl. mobile listing card) | Live browser screenshot + DOM/CSS telemetry |
| **Realtor.com** | https://www.realtor.com/ | Tier 2 | **BLOCKED** (HTTP 429 rate/bot gate) | None | Access limitation recorded |
| **Redfin** | https://www.redfin.com/ | Tier 2 | **BLOCKED** (HTTP 405 "Let's confirm you are human") | None | Access limitation recorded |
| **Rightmove** | https://www.rightmove.co.uk/ | Tier 2 | **BLOCKED** (HTTP 403 Forbidden) | None | Access limitation recorded |
| **The Modern House** | https://www.themodernhouse.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Sotheby's Realty** | https://www.sothebysrealty.com/ | Tier 3 | **BLOCKED** (HTTP 202 AWS WAF "Let's confirm you are human") | None (challenge capture deleted) | Access limitation recorded |
| **Knight Frank** | https://www.knightfrank.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Savills** | https://www.savills.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |
| **Douglas Elliman** | https://www.elliman.com/ | Tier 3 | **VISUALLY CAPTURED** | Home (1440×900) | Live browser screenshot + DOM/CSS telemetry |

### 3.3 UI Component Libraries & Visual Design References (29 Verified)

| Group | Reference | Verified Final URL | HTTP Status | License / Commercial Model |
|---|---|---|---|---|
| Primary | **shadcn/ui** | https://ui.shadcn.com/ | 200 | MIT (copy-paste code ownership; already configured via `components.json`) |
| Primary | **Radix UI** | https://www.radix-ui.com/ | 200 | MIT (already installed across 15 packages in `package.json`) |
| Primary | **Origin UI → coss ui** | https://coss.com/ui *(redirected from originui.com)* | 200 | MIT (copy-paste React/Tailwind form, slider, combobox primitives) |
| Primary | **21st.dev** | https://21st.dev/ | 200 | Mixed per component (check MIT per component before adoption; freemium registry) |
| Primary | **Aceternity UI** | https://ui.aceternity.com/ | 200 | Free subset + paid All-Access commercial license (use selectively; avoid SaaS glow bloat) |
| Primary | **React Bits** | https://reactbits.dev/ | 200 | MIT + Commons Clause (free for end products; no library redistribution) |
| Primary | **Magic UI** | https://magicui.design/ | 200 | MIT (150+ core components) + paid Pro tier |
| Primary | **Motion Primitives** | https://motion-primitives.com/ | 200 | MIT (`motion` v12.4.7 already installed in `package.json`!) |
| Primary | **Animate UI** | https://animate-ui.com/ | 200 | Source-available non-redistribution license (commercial end-products allowed) |
| Primary | **Cult UI** | https://www.cult-ui.com/ | 200 | MIT core registry (shadcn CLI compatible) |
| Additional | **Untitled UI** | https://www.untitledui.com/ | 200 | Freemium / paid Figma & React UI kit (reference for enterprise dashboard patterns) |
| Additional | **Tailwind Plus** | https://tailwindcss.com/plus/login | 200 (login wall) | Commercial paid Tailwind UI license |
| Additional | **Preline UI** | https://preline.co/ | 200 | MIT core + paid Pro |
| Additional | **HyperUI** | https://www.hyperui.dev/ | 200 | MIT (pure Tailwind copy-paste patterns) |
| Additional | **Flowbite** | https://flowbite.com/ | 200 | MIT core + paid Pro |
| Additional | **daisyUI** | https://daisyui.com/ | 200 | MIT (do NOT install — competing utility component class system) |
| Additional | **HeroUI** | https://heroui.com/ | 200 | MIT (do NOT install — competing design system) |
| Additional | **Mantine** | https://mantine.dev/ | 200 | MIT (reference for complex inputs/datepickers; do NOT mix runtime CSS with Radix+Tailwind) |
| Additional | **Park UI** | https://park-ui.com/ | 200 | MIT (Ark UI based; reference only) |
| Additional | **hover.dev** | https://www.hover.dev/ | 200 | Freemium / paid Motion components |
| Visual Research | **Mobbin** | https://mobbin.com/ | 200 | Freemium UX flow library |
| Visual Research | **Refero** | https://refero.design/ | 200 | Freemium web design patterns |
| Visual Research | **Godly → Recent** | https://recent.design/?ref=godly | 200 | Free inspiration gallery |
| Visual Research | **Dribbble** | https://dribbble.com/ | 202 | Public visual inspiration |
| Visual Research | **Page Flows** | https://pageflows.com/ | 200 | Paid UX user-flow recordings |
| Visual Research | **Awwwards** | https://www.awwwards.com/ | **403 Blocked** | Access limitation recorded |
| Visual Research | **Land-book** | https://land-book.com/ | **403 Blocked** | Cloudflare challenge — recorded |
| Visual Research | **Behance** | https://www.behance.net/ | **403 Blocked** | Access limitation recorded |
| Visual Research | **Lapa Ninja** | https://www.lapa.ninja/ | **403 Blocked** | Cloudflare challenge — recorded |

---

## 4. Complete Visual Evidence & Screenshot Registry

All screenshots were captured on **2026-12-13** using local headless Chromium (`Playwright 1.65.1`). Competitor captures are strictly internal research artifacts and must never be used in production.

### 4.1 Property25 Baseline Screenshots (`screenshots/property25-baseline/`)
- `home-desktop-1280x800-fold.png` — Homepage above-the-fold at 1280×800 (shows 795px hero clipping bottom quick-link bar)
- `home-desktop-1440x900-fold.png` & `home-desktop-1440x900-full.png` — Homepage fold & full page (`7,383px` height, duplicate spotlight, broken city thumbnails, Burgundy text flood)
- `home-desktop-1920x1080-fold.png` — Wide desktop fold (`800px` hero height, slight section 2 peek)
- `home-tablet-768x1024-fold.png` — Tablet fold (`931px` expanded vertical desktop search card)
- `home-mobile-360x800-fold.png` — Narrow mobile fold (`propert` wordmark truncation!)
- `home-mobile-390x844-fold.png` & `home-mobile-390x844-full.png` — Standard iPhone fold & full (`property2!` wordmark truncation, `13,813px` total height)
- `home-mobile-430x932-fold.png` — Large mobile fold
- `search-desktop-1440x900.png` & `search-mobile-390x844.png` — `/search` results (badge collision on photos, Burgundy text flood, missing sidebar filters)
- `properties-workspace-desktop-1440x900.png` & `properties-workspace-mobile-390x844.png` — `/properties` AdvancedSearchWorkspace (550–630px stacked chrome bars above first listing)
- `property-detail-desktop-1440x900.png` & `property-detail-mobile-390x844.png` — `/property/dlf-the-camellias-sector-42-golf-course-road-gurgaon` (blank gated gallery, legacy `"Sasti Properties Verified Desk"`, cross-city similar listings, mobile sticky bar overlap)
- `cities-desktop-1440x900.png` & `cities-mobile-390x844.png` — `/cities` (23 of 36 featured cities lack imagery; Early Access ₹25 popup shown)
- `projects-desktop-1440x900.png` & `projects-mobile-390x844.png` — `/projects` (0 published projects honest empty state; pill select styling drift)
- `post-property-desktop-1440x900.png` & `post-property-mobile-390x844.png` — `/post-property` (waitlist lock state)
- `emi-calculator-desktop-1440x900.png` & `emi-calculator-mobile-390x844.png` — `/resources/emi-calculator` (crushed 6-line H1 flex collision on desktop)
- `compare-desktop-1440x900.png` & `compare-mobile-390x844.png` — `/compare`
- `login-desktop-1440x900.png` & `login-mobile-390x844.png` — `/login` redirecting to `/?register=1` (`Claim Your ₹25 Offer` waitlist modal)
- `broker-onboarding-desktop-1440x900.png` & `broker-onboarding-mobile-390x844.png` — `/broker/onboarding` redirecting to `/?register=1`

### 4.2 Indian Competitor Screenshots (`screenshots/indian-competitors/`)
- `magicbricks-home-desktop-1440x900.png`, `magicbricks-home-mobile-390x844.png`, `magicbricks-search-desktop-1440x900.png`, `magicbricks-search-mobile-390x844.png`
- `nobroker-home-desktop-1440x900.png`, `nobroker-home-mobile-390x844.png`, `nobroker-search-desktop-1440x900.png`, `nobroker-detail-desktop-1440x900.png`
- `proptiger-home-desktop-1440x900.png`, `proptiger-home-mobile-390x844.png`
- `1acre-home-desktop-1440x900.png`, `1acre-home-mobile-390x844.png`, `1acre-map-desktop-1440x900.png`
- `commonfloor-home-desktop-1440x900.png`
- `indiaproperty-home-desktop-1440x900.png`
- `quikr-home-desktop-1440x900.png`
- `sulekha-home-desktop-1440x900.png`
- `ghar-home-desktop-1440x900.png`

### 4.3 International Competitor Screenshots (`screenshots/international-competitors/`)
- `propertyfinder-home-desktop-1440x900.png`, `propertyfinder-home-mobile-390x844.png`, `propertyfinder-search-desktop-1440x900.png`, `propertyfinder-search-mobile-390x844.png`, `propertyfinder-projects-desktop-1440x900.png`, `propertyfinder-detail-desktop-1440x900.png`
- `airbnb-home-desktop-1440x900.png`, `airbnb-home-mobile-390x844.png`
- `compass-home-desktop-1440x900.png`, `compass-home-mobile-390x844.png`
- `themodernhouse-home-desktop-1440x900.png`
- `knightfrank-home-desktop-1440x900.png`
- `savills-home-desktop-1440x900.png`
- `elliman-home-desktop-1440x900.png`

### 4.4 Isolated Concept Previews & Captures (`concepts/` & `screenshots/concepts/`)
- `concepts/direction-a-indian-marketplace.html` → `direction-a-indian-marketplace-{desktop-1440x900-fold,desktop-1440x900-full,mobile-390x844-fold}.png`
- `concepts/direction-b-international-marketplace.html` → `direction-b-international-marketplace-{desktop-1440x900-fold,desktop-1440x900-full,mobile-390x844-fold}.png`
- `concepts/direction-c-nextgen-marketplace.html` → `direction-c-nextgen-marketplace-{desktop-1440x900-fold,desktop-1440x900-full,mobile-390x844-fold}.png`

---

## 5. Research Limitations & Honesty Disclosures

1. **WAF / Anti-Bot Access Restrictions:** 11 external competitor sites (including Tier 1 references Housing.com, 99acres, Square Yards, Bayut, and Zillow) enforce automated bot/WAF gates (`HTTP 403/405/406/429/503/202`). Per ethical and security rules, no challenge bypass was attempted. Observations for those platforms are explicitly labeled as **Secondary Public UX Documentation (Not Visually Inspected)** and are never scored as live visual audits.
2. **Waitlist Mode on Live Deployment:** `https://property25-new-476a7f.vercel.app/` currently runs with `PUBLIC_WAITLIST_MODE=true`. Consequently, `/login`, `/register`, `/broker/onboarding` redirect to `/?register=1`, `/post-property` displays the paused-listing lock notice, and authenticated buyer/owner/broker/admin dashboards were audited via source code rather than live authenticated sessions.
3. **Live Inventory Density:** The deployed Vercel database currently contains **5 active residential listings** and **0 published projects**, which reveals real low-inventory edge cases (empty project states, unbalanced 5-card grids, cross-city similar-listing fallbacks) but prevents live visual stress-testing of 100+ listing pagination or commercial/plot cards on production.

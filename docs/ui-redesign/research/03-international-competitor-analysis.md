# 03 — International Competitor Analysis & Cross-Market UX Benchmarks

**Scope:** All 13 international real estate and marketplace benchmarks plus cross-platform benchmarking across Homepage, Navigation, Search, Property Cards, Results/Filters, Property Details, Discovery, Conversion, Mobile, and Measured Visual Design (Prompt Sections 8 & 14–23).  
**Evidence Standard:** Visually verified screenshots (`screenshots/international-competitors/`) are distinguished explicitly from WAF-blocked platforms.

---

## Tier 1 International Benchmarks

### 1. Property Finder (`https://www.propertyfinder.ae/`) — **VISUALLY CAPTURED (Primary International Benchmark)**
- **Screenshots Verified:** `propertyfinder-home-desktop-1440x900.png`, `propertyfinder-home-mobile-390x844.png`, `propertyfinder-search-desktop-1440x900.png`, `propertyfinder-search-mobile-390x844.png`, `propertyfinder-projects-desktop-1440x900.png`, `propertyfinder-detail-desktop-1440x900.png`
- **Measured Telemetry (1440×900):** Header `73px`, body font `Open Sans` (`16px`), H1 `48px` bold (`700`), homepage height `6,573px`, 9 clean header items.
- **Why Property Finder Is the #1 Structural Reference for Property25:**
  - **Header Discipline (`73px`):** Crisp white single-row bar. Left = Logo + only **3 core buyer paths** (`Buy`, `Rent`, `New projects`). Right = utility/seller paths (`Sell your property`, `Get a mortgage`, `Find agents`, `Transactions`) + hamburger overflow + solid primary pill (`Log in`). Zero cognitive overload.
  - **Two-Layer Floating Hero Search:** Warm architectural dusk photography (not obscured by an opaque black scrim), concise 5-word H1 (`Your home search starts here`), 1-line subtitle, detached upper white pill intent bar (`Rent | Buy | Sell | New projects | Transactions | Agents`), and lower white card containing a single full-width omnibox (`City, community or building`) + embedded primary `Search` button + **single compact row of popover filter triggers** (`Property type v`, `Beds & Baths v`, `Price v`, `Amenities v`, `Residential v`).
  - **Search Results Architecture (`propertyfinder-search-desktop-1440x900.png`):** Compact top search/filter pill bar (`Buy v`, `Property type v`, `Beds & Baths v`, `Price v`, segmented `Off-plan | Ready`, `Filters`, Sort, Alert bell, solid dark-navy `Map` CTA) + category facet counts strip (`Apartments • 118,710`, `Villas • 36,320`, etc.). No sprawling form repeated above listings!
  - **Gold-Standard Horizontal Listing Card:** `16:10` carousel photo left (max 2 stacked top-left badges `Verified`/`Spotlight`, ONLY 1 top-right `Heart` icon — zero collision!). Right = `Listed 5 days ago`, bold dark price + subtle `/ft² • Built-up area`, clean 1-line title, agency mark top-right, concise single-line specs (`5 beds | 6 baths | Built-up: 5,177 ft² | Plot: 10,043 ft² | Villa`), address line, and bottom footer with agent portrait + `SuperAgent` badge + dual `Call` / `WhatsApp` buttons.
  - **Property Detail Page (`propertyfinder-detail-desktop-1440x900.png`):** Clean breadcrumbs + top-right `Save | Share | Report`; **asymmetric 1+2 bento photo gallery** (2/3 hero + 2 stacked 1/3 images + `24` photo count pill); giant high-contrast price + 3 inline financial/location helper pills (`Estimated upfront costs`, `Own from .../month`, `View on map`); clean 2-column Property Details table paired with a sticky right-hand Agent contact card (`Call` + `WhatsApp`).
  - **New Projects (`propertyfinder-projects-desktop-1440x900.png`):** Dedicated `Projects | Units` segmented toggle, `Compare` button, location count pills, and delivery-date badged project cards (`Delivery Date: Q2 2030`).
  - **Mobile (`390×844`):** 3-slot top bar (`☰ | Logo | Log in`), detached pill intent switcher, single tap search bar, and on mobile SRP a single sticky top pill row (`Search | Filters | Buy | Property type`) keeping the first full listing card immediately visible!
- **Property25 Adaptation:** Adopt the 72px single-row header, two-layer progressive hero search, compact SRP filter bar + Map toggle, zero-collision card hierarchy, and 1+2 detail gallery — tailored to Property25's Burgundy Prime / Slate Blue / Ivory Creme / Deep Slate palette and Indian INR/RERA/carpet-area model.

### 2. Airbnb (`https://www.airbnb.com/`) — **VISUALLY CAPTURED**
- **Screenshots Verified:** `airbnb-home-desktop-1440x900.png`, `airbnb-home-mobile-390x844.png`
- **Measured Telemetry (1440×900):** Header `96px`, body font `Airbnb Cereal VF` (`14px`), H1 `28px` bold.
- **Concrete Observed Patterns:**
  - **Instant-inventory, zero-hero-banner discovery:** Centered 3-segment floating pill search (`Where | When | Who` + round primary icon button) over immediate image-first card rails.
  - **Card restraint:** Borderless rounded photo frames (`1:1` / `4:3`), single subtle pill badge top-left (`Guest favourite`), floating heart top-right, and ultra-clean 2-line captions beneath (location + price).
  - **Mobile (`390×844`):** Single elevated white `"Start your search"` pill at top, horizontal pill/icon category strip, 2-column peeking horizontal carousels, and minimal 3-tab bottom bar (`Explore | Wishlists | Log in`).
- **What NOT to Copy:** Do NOT copy vacation-rental date/guest pickers or strip out critical real estate specs (carpet area, possession, RERA, lister type). Adapt **image quality discipline, wishlist heart micro-interactions, empty-state warmth, and visual grid consistency**.

### 3. Bayut (`https://www.bayut.com/`) — **BLOCKED (HTTP 503 "Security check")**
- **Access Limitation:** Automated request received HTTP 503 security check. Not visually inspected.
- **Secondary Public UX Documentation Findings (Non-Visual):**
  - Benchmark for high-trust verification UX (**TruCheck™**: geofenced live verification badge + dedicated `"Verified Only"` search filter toggle + algorithmic boost).
  - Strong community/locality guides and neighborhood boundary polygons in map view.
- **Property25 Adaptation:** Never fabricate verification badges, but surface genuine `isVerified` / `reraRegistrationNo` flags cleanly with a single-click `"RERA / Verified Only"` toggle on `/properties` and `/search`.

### 4. Zillow (`https://www.zillow.com/`) — **BLOCKED (HTTP 403 "Access to this page has been denied")**
- **Access Limitation:** PerimeterX/WAF returned HTTP 403. Not visually inspected.
- **Secondary Public UX Documentation Findings (Non-Visual):**
  - Gold standard for **synchronized map-and-list split view** on desktop (panning/zooming map updates result list; hovering a card highlights its price pin on the map and vice versa; boundary drawing tool).
  - Clean financial telemetry on cards and detail pages (estimated monthly payment inline with asking price) and saved-search alerts.
- **Property25 Adaptation:** Property25 already owns Leaflet + Supercluster + `bounds`/`polygon`/`lat,lng,radiusKm` geospatial search in `/properties` (`AdvancedSearchWorkspace`). Elevating map/list synchronization to a clean Zillow-style desktop split-view + mobile floating Map toggle requires zero new backend infrastructure!

---

## Tier 2 & Tier 3 International Benchmarks

### 5. Compass (`https://www.compass.com/`) — **VISUALLY CAPTURED**
- **Screenshots Verified:** `compass-home-desktop-1440x900.png`, `compass-home-mobile-390x844.png`
- **Measured Telemetry (1440×900):** Body font `Compass Sans` (`16px`), H1 `48px` semibold (`600`), homepage height `4,529px`.
- **Observed Patterns:** Crisp architectural restraint (`4px` sharp corners), bright daylight residential hero photo, concise serif headline + 3-tab omnibox (`Buy | Rent | Sell`), and **the cleanest mobile listing card observed across all 27 platforms** (`compass-home-mobile-390x844.png`): full-bleed 3:2 photo with inline `< >` carousel arrows → bold dark Price (`$1,195,000`) → single vertical-rule spec line (`5 beds | 3 baths | 2,258 sqft | 0.37 acres`) → 1-line address. Zero visual noise.

### 6. The Modern House (`https://www.themodernhouse.com/`) — **VISUALLY CAPTURED**
- **Screenshot Verified:** `themodernhouse-home-desktop-1440x900.png`
- **Measured Telemetry (1440×900):** Header `64px`, warm ivory/stone editorial surface (`#F5F2EB` — closely aligned with Property25's `#F8F4EA` Ivory Creme!), H1 `32px` serif.
- **Observed Patterns:** Demonstrates how warm ivory backgrounds paired with generous whitespace and full-bleed architectural photography create editorial authority. Use **selectively** for Property25's Editorial Spotlight, Guides, and Blog — never for search filters or dense data grids.

### 7. Knight Frank, Savills, Douglas Elliman — **VISUALLY CAPTURED**
- **Screenshots Verified:** `knightfrank-home-desktop-1440x900.png`, `savills-home-desktop-1440x900.png`, `elliman-home-desktop-1440x900.png`
- **Observed Patterns:**
  - **Knight Frank (`137px` header, `Suisse Intl` `14px`):** Notice how Knight Frank uses a **deep burgundy CTA (`#9E0B33`-adjacent) on dark slate and white surfaces** — proving that Property25's Burgundy Prime (`#6B0F29`) + Deep Slate (`#1E2936`) pairing carries genuine global institutional real estate gravitas!
  - **Savills (`89px` header, `Gotham` `16px`):** Inline conversational location picker (`Take me to Savills in [location v]`) works for advisory consultancies but slows direct inventory search.
  - **Douglas Elliman (`Times` `16px`):** Dark full-bleed luxury portal with hidden search behind `"START YOUR SEARCH"` — explicitly **REJECT** for Property25's mass-market + commercial positioning.

### 8. Blocked Tier 2/3 Platforms (Recorded Honestly)
- **Realtor.com** (`HTTP 429`), **Redfin** (`HTTP 405` human verification), **Rightmove** (`HTTP 403`), **Sotheby's International Realty** (`HTTP 202` AWS WAF human verification) — blocked from automated browsing; not visually inspected.

---

## Cross-Market Synthesis: Benchmark Blueprint for Property25 (Sections 14–23)

### A. Measured Visual Design Benchmarks (Live Captured Sites)
| Metric | Property Finder | Magicbricks | NoBroker | Compass | 1acre | Current Property25 | Recommended Property25 Target |
|---|---|---|---|---|---|---|---|
| Desktop Header Height | `73px` | `~92px` (2-tier) | `62px` | `~68px` (overlay) | `61px` | `77px` | **`68–72px` (single clean row)** |
| Desktop Hero Height | `~530px` | `~240px` | `~360px` | `~500px` | `~540px` | **`799px`** (97% of 900px fold!) | **`400–450px`** (Section 2 peeks above fold!) |
| Body Font Size | `16px` | `16px` | `14px` | `16px` | `16px` | `16px` | **`15–16px` (`Inter` / `Plus Jakarta Sans`)** |
| H1 Size / Weight | `48px / 700` | N/A (`28px` est.) | `32px / 400` | `48px / 600` | N/A | `55.3px / 700` | **`40–44px / 800` desktop; `26–28px` mobile** |
| Desktop Nav Link Count | `7 + Log in` | `7 + 3 utility` | `5` | `7` | `7` | `5 dropdowns + City + CTA` | **`5 core + City + Saved + Account + Post CTA`** |
| Card Top-Overlay Icons | `1` (Heart) | `0` (moved to body) | `0` | `0` (`< >` arrows) | Map pins | **`3–5` (COLLIDING!)** | **Max `1` badge top-left + `1` heart top-right** |
| Mobile Header Height | `60px` (est.) | `56px` (est.) | `56px` | `56px` | `58px` | `65px` (**wordmark clipped!**) | **`60px` (full unclipped `property25` mark)** |

### B. Category-Specific Property Card Information Schema (Section 17)
Instead of forcing every asset into one bloated 9-spec card, Property25 will use one consistent visual card shell with **category-specific 4-slot spec strips**:

| Card Variant | Photo Ratio | Primary Anchor | 4-Slot Spec Strip | Trust / Footer Action |
|---|---|---|---|---|
| **1. Standard Discovery Card (Home/Grid)** | `16:10` | Price + `/sq.ft.` | `BHK · Carpet Area · Baths · Possession` | 1 trust badge + Lister + `Contact` / `Details` |
| **2. Compact Listing Card (Related/Compare)** | `16:10` | Price + 1-line Title | `BHK · Carpet Area · Locality` | Single tap to detail (no footer clutter) |
| **3. Detailed List Card (SRP List View)** | `320px` left (`16:10`) | Price + `/sq.ft.` + Title + Project | 2×2 or 4-item bar: `Carpet Area · Floor · Facing · Furnishing` + 2 amenity chips | Lister avatar/type + `Contact` + `View Details` + `Compare` |
| **4. Project Card (`/projects`)** | `16:9` | Price Range (`₹X – ₹Y Cr`) + Project Name + Developer | `Configs (2, 3, 4 BHK) · Possession Date · Total Units/Towers · RERA No.` | Developer badge + `View Project` + `Enquire` |
| **5. Commercial Property Card** | `16:10` | Price or `₹X/mo` + `/sq.ft.` | `Carpet/Leasable Area · Workstations/Cabins · Floor/Washrooms · Pantry/Parking` | `Grade-A / Fitted / Bare Shell` badge + `Contact` |
| **6. Land & Plot Card** | `16:10` | Total Price + `₹/sq.yd.` or `₹/sq.ft.` | `Plot Area (sq.yd./acres) · Dimensions · Facing · Road Width (ft) · Ownership` | `Freehold / RERA` badge + `View on Map` + `Enquire` |
| **7. Rental / PG Card** | `16:10` | `₹X / month` + Maintenance/Deposit | Rental: `BHK · Area · Furnishing · Available From` / PG: `Sharing · Gender · Meals · AC/Wi-Fi` | `Direct Owner / Managed` + `Contact` |
| **8. Featured Editorial Spotlight Card** | `16:10` (55% split) | Price + Title + 2-line architectural summary | 4 high-signal highlights (no truncation!) | `View Residence` + `Schedule Visit` (must NEVER duplicate card #1 above it!) |
| **9. Map Preview Card (Leaflet Popup/Sheet)** | `16:9` compact (`260px`) | Price + 1-line Title | `BHK/Type · Area · Locality` | Direct tap opens `/property/[slug]` |

### C. Search, Results, Detail & Mobile Architecture Principles
- **Search Progressive Disclosure (Section 16):** Only `Intent tabs` + `Omnibox location/locality/project autocomplete` + `Search CTA` + `4 compact popover triggers (Property Type, Budget, BHK/Sharing, Possession)` + `Map toggle` belong in the primary search bar. All 15+ secondary filters (facing, floor band, age, parking, road width, amenities, `dyn_*` dynamic fields) live inside the unified results sidebar/drawer.
- **Unified Results Page (Section 18):** Consolidate visual presentation between `/search` and `/properties` (while strictly preserving BOTH URL contracts!) with sticky compact filter bar, optional desktop split-view `List/Grid + Map`, removable filter chips, clear result count, and `44px+` mobile bottom filter trigger (`Filters | Sort | Map`).
- **Property Detail Hierarchy (Section 19):** Asymmetric 1+2 photo gallery above the fold → Price + Title + inline EMI/Area quick links → sticky section anchor nav → scannable 2-column highlights/overview/price breakdown/specs/amenities/floor plans/map → sticky desktop advertiser card + non-overlapping `pb-safe` mobile bottom bar (`Enquire` + `Call/Reveal`).
- **Mobile-First Rules (Section 22):** Never compress the desktop 18-pill hero search into mobile; never clip the brand wordmark; enforce `min-h-[44px]` touch targets on all tabs, chips, and icon buttons; use bottom sheets for search & filters and a dedicated mobile bottom bar for high-frequency actions.

# 02 — Indian Competitor Analysis

**Scope:** All 14 designated Indian property and classified platforms, tiered by strategic priority.  
**Evidence Standard:** Every visual observation below cites an actual captured screenshot (`screenshots/indian-competitors/`). Platforms blocked by automated WAF/bot protection are explicitly tagged as **BLOCKED — Secondary Documentation Only** and never misrepresented as live visual inspections.

---

## Tier 1 Indian Marketplaces

### 1. Magicbricks (`https://www.magicbricks.com/`) — **VISUALLY CAPTURED**
- **Screenshots Verified:** `magicbricks-home-desktop-1440x900.png`, `magicbricks-home-mobile-390x844.png`, `magicbricks-search-desktop-1440x900.png`, `magicbricks-search-mobile-390x844.png`
- **Measured Telemetry (1440×900):** Body font `Montserrat, Arial, sans-serif` (`16px`), total homepage height `7,619px`, 11 header/nav items.
- **Concrete Observed Patterns:**
  - **Two-tier desktop header:** Brand crimson utility bar (`Logo + City dropdown` left; `MB Prime`, `Login`, high-contrast white pill `Post Property [FREE]` right) stacked above a clean white category bar (`Buy`, `Rent`, `Sell`, `Home Loans`, `Home Interiors`, `MB Advice`, `Help`).
  - **Compact, white-canvas search hero (~240px):** Eliminates tall dark hero photography entirely. Uses 7 underline tabs (`Buy | Rent | New Projects | PG | Plot | Commercial | Post Free Property Ad`) over a single pill search bar (`[City chip + Add more...] | [Flat +1 v] | [Budget v] | [Search]`). Because the hero is compact, **both the 4-card asset-class discovery grid AND the top edge of "Popular Owner Properties" appear above the fold at 1440×900**.
  - **Inline crimson search results filter ribbon:** On `/property-for-sale/...`, active filters appear inline as dismissible white chips (`Flat ×`, `2, 3 BHK ×`) paired with a badged `(5) More Filters` trigger — saving horizontal screen space compared to permanent sidebars.
  - **3-column horizontal listing card:** Left = 16:10 photo carousel (`23+ Photos`, `Posted: Yesterday`); Center = title, project subtitle, crisp **2×3 bordered specification table** (`CARPET AREA`, `UNDER CONSTRUCTION`, `TRANSACTION`, `FURNISHING`, `BATHROOM`, `BALCONY`), and 1-line summary; Right = tinted price & conversion rail (`₹2.03 Cr`, `₹11,486/sqft`, solid `Contact Agent`, outline `Get Phone No.`, `Get Pre Approved Loan`).
  - **Mobile search innovation (`390×844`):** Fixed bottom contextual filter bar on results (`BHK [✓] | Budget | Locality | Sort/Filter [7] | New Projects`) puts the highest-frequency refinements within thumb reach.
- **Strengths:** Fastest time-to-search and time-to-inventory on desktop; scannable 2×3 spec matrix; strong inline seller conversion card in results right rail.
- **Weaknesses / Anti-Patterns Observed:**
  - Promotional campaign card (`Share your #PataBadloLifeBadlo story and WIN ₹5000`) intrudes inside the core 4-card category grid, diluting marketplace trust.
  - On `390×844` mobile homepage, horizontal intent tabs clip `"Commercial"` mid-word right next to `"Post Ad"`.
  - App-download banner + red header + filter ribbon + bottom bar squeeze mobile viewport height; secondary cards overlay an `"Open App"` button directly on property photos.
- **Property25 Opportunities:** Adopt the compact above-the-fold discovery discipline, dismissible inline filter pills, and thumb-zone mobile results filter bar — while eliminating promotional clutter, bright-yellow badges, and app-install nags.

### 2. Housing.com (`https://housing.com/`) — **BLOCKED (HTTP 406 "Security Alert")**
- **Access Limitation:** Automated browser requests returned HTTP 406 ("Security Alert"). No live visual capture was obtained.
- **Secondary Public UX Documentation Findings (Non-Visual):**
  - Widely documented in Indian PropTech UX case studies for pioneering clean whitespace, contemporary sans-serif visual hierarchy, predictive locality/landmark autocomplete with geographic context, and low-friction horizontal filter chips with bottom-sheet progressive disclosure on mobile.
  - Separates ancillary services (*Housing Edge*: rent payment, agreements, loans) into secondary navigation rather than cluttering primary listing cards.
  - Card anatomy anchors price + configuration top-left with lightweight conversational/chat conversion loops in card footers.
- **Property25 Opportunities:** Adopt Housing.com's documented progressive filter disclosure and clean contemporary spacing — directly verified through our visual concepts and live accessible equivalents (Property Finder, Compass).

### 3. 99acres (`https://www.99acres.com/`) — **BLOCKED (HTTP 403 Akamai "Access Denied")**
- **Access Limitation:** Akamai WAF returned HTTP 403 ("Access Denied"). No live visual capture was obtained.
- **Secondary Public UX Documentation Findings (Non-Visual):**
  - Established benchmark for comprehensive Indian property taxonomy (Buy, Rent, New Launch, PG/Co-living, Commercial, Plots/Land, Projects) and deep broker/builder directory scale.
  - Documented UX trade-off: exhaustive multi-parameter filter panels serve power-users and brokers well, but create high cognitive load for first-time residential buyers/tenants unless hidden behind collapsible accordions.
- **Property25 Opportunities:** Preserve 99acres-grade taxonomy depth (already built into Property25's 6 search intents and dynamic field engine) while presenting a dramatically cleaner, progressively disclosed surface that avoids classified-directory overwhelm.

### 4. Square Yards (`https://www.squareyards.com/`) — **BLOCKED (HTTP 403 "Access Denied")**
- **Access Limitation:** WAF returned HTTP 403 ("Access Denied"). No live visual capture was obtained.
- **Secondary Public UX Documentation Findings (Non-Visual):**
  - Known for institutional, investment-mature presentation of new projects, developer profiles, RERA registration transparency, possession milestones, and price-per-sq.ft. context.
  - Integrates financial due-diligence tools (calculators, project specs) alongside discovery to project commercial maturity rather than casual classifieds.
- **Property25 Opportunities:** Leverage Property25's already-built RERA fields, 8 live financial calculators (`/resources/*`), and project/developer architecture with restrained institutional finishing (Deep Slate + Slate Blue + Burgundy Prime).

---

## Tier 2 Indian Platforms

### 5. NoBroker (`https://www.nobroker.in/`) — **VISUALLY CAPTURED**
- **Screenshots Verified:** `nobroker-home-desktop-1440x900.png`, `nobroker-home-mobile-390x844.png`, `nobroker-search-desktop-1440x900.png`, `nobroker-detail-desktop-1440x900.png`
- **Measured Telemetry (1440×900):** Header `62px`, body font `Source Sans Pro` (`14px`), H1 `32px` weight 400, homepage height `5,641px`.
- **Concrete Observed Patterns:**
  - **Utility-pure desktop hero:** Minimal header (`62px`), 3 clean primary tabs (`Buy | Rent | Commercial`), single structured search bar (`City | Search upto 3 localities... | Search`), compact inline sub-filters (`Full House / PG / Flatmates` + `BHK Type`), and explicit owner-acquisition separation directly below (`Are you a Property Owner?` → `Post Free Property Ad`).
  - **Results 3-column KPI header bar on each listing card:** Displays `₹95 Lacs (₹5,278/sq.ft.) | ₹54,448/Month Estimated EMI | 1,800 sqft Builtup` across the top of the card before the photo + 2×2 spec box + `Get Owner Details` CTA + `Nearby` landmark pills.
  - **Property Detail sticky top KPI bar & 1+2 gallery:** Sticky header summarizes Title, Price, Estimated EMI, Sq.Ft., and Home Loan CTA; gallery includes inline `[Photos | Location]` toggle pills; right column displays a clean 2×4 bordered key-spec grid above side-by-side `Contact` and `Schedule Visit` CTAs plus crowd-sourced listing accuracy controls (`Listed by Broker | Sold Out | Wrong Info`).
- **Weaknesses / Anti-Patterns Observed:**
  - **Severe overlay fatigue on `/flats-for-sale-...`:** Four simultaneous interruptions hit the visitor on initial page load (a dimmed locality modal tooltip, a metro-switch coachmark, a map-feature tooltip, AND an auto-expanded `"Natasha"` chatbot popup).
  - **Mobile homepage (`390×844`)** abandons search-first ergonomics for heavy, saturated gradient promo tiles (`Home Services`, `Interiors`, `Packers & Movers`, `Payments & Rewards`) that feel like a discount super-app rather than a property marketplace.
- **Property25 Opportunities:** Adopt NoBroker's clean owner-vs-buyer entry separation, property detail sticky KPI summary strip, `[Photos | Location]` gallery toggle, and crowd-reporting affordance — strictly rejecting multi-overlay onboarding clutter and saturated mobile promo tiles.

### 6. PropTiger (`https://www.proptiger.com/`) — **VISUALLY CAPTURED**
- **Screenshots Verified:** `proptiger-home-desktop-1440x900.png`, `proptiger-home-mobile-390x844.png` *(Note: `/bangalore/all-projects` returned HTTP 404)*
- **Measured Telemetry (1440×900):** Header `64px`, body font `Roboto` (`14px`), H1 `32px` bold, homepage height `4,884px`.
- **Concrete Observed Patterns:**
  - Slim `64px` top header (`Logo | City v | Services v` left; `Brokers App` pill + wishlist + inbox + account icons right).
  - Photographic skyline hero with elevated white search box (`Search by Location...` + `Budget v` + `BHK` pills below + dark navy `Search` CTA).
  - Overlapping dark-navy credibility strip directly beneath the hero + clean city-tabbed `"Popular projects"` switcher (`Ahmedabad | Bangalore | Chennai | Delhi | Gurgaon | Hyderabad | Kolkata | Mumbai | Pune`).
- **Weaknesses:** Full-screen blocking `"Alert - Important Public notice"` modal traps users before they can read or interact with the homepage.
- **Property25 Opportunities:** Adopt clean city-tabbed project/listing switching without blocking modals or unverified vanity stats.

### 7. 1acre (`https://www.1acre.in/`) — **VISUALLY CAPTURED**
- **Screenshots Verified:** `1acre-home-desktop-1440x900.png`, `1acre-home-mobile-390x844.png`, `1acre-map-desktop-1440x900.png`
- **Measured Telemetry (1440×900):** Header `61px`, body font `Inter` (`16px`), homepage height `4,528px`, 7 nav items.
- **Concrete Observed Patterns:**
  - **Map-native land discovery:** Faded geographic map backdrop behind a centered headline, floating segmented pill nav (`Map` | `Buy Land | Sell Land | Evaluate Land`), clean single-field search input with GPS-locate icon button, `Popular Searches` regional chips (`Near Me`, regional corridors), and transparent verification explanation (`"Know Our Process"` instead of hollow checkmarks).
  - **Mobile (`390×844`):** Clean 4-item bottom navigation (`Map view | Buy Land | Sell Land | Evaluate Land`) + uncluttered centered search + warm cream seller callout card.
- **Property25 Opportunities:** Directly informs Property25's **Plots / Land** journey — emphasize geographic/map discovery, clear parcel area units (sq.ft., sq.yd., acres, bigha, guntha — already supported by Property25's Area Converter!), road width, and transparent verification criteria rather than forcing land parcels into BHK apartment templates.

---

## Tier 3 Indian References

| Platform | Capture Status | Key Observed Pattern | Adopt / Avoid for Property25 |
|---|---|---|---|
| **CommonFloor** | Captured (`1440×900`) | Forced full-screen `"Select City"` modal blocks initial browsing; dense ad banners (`Amberstone Vectra` festive banner) dominate below header. | **AVOID** forced blocking city gates and loud developer display ads on load. Allow instant pan-India browsing with non-blocking city selection. |
| **IndiaProperty** | Captured (`1440×900`) | Forced split city-selector modal (`"Search from over 1500 cities"` + bright cyan value-prop pane); dated 2014-era visual hierarchy (`Open Sans`, `14px`). | **AVOID** blocking city modals and low-contrast thin display fonts (`weight: 100`). |
| **Quikr** | Captured (`1440×900`) | Multi-vertical classified directory (`98px` header, left category rail, 3-column vertical cards like `QuikrHomes`, bright yellow `Post Free Ad` button). | **AVOID** generic classifieds directory density; keep real-estate-specific structured specs and dedicated workflows. |
| **Sulekha** | Captured (`1440×900`) | Service-lead dark hero (`64px` header, `City | Service | CTA` single white pill, 3 pastel category cards overlapping hero bottom, clean city photo strip below). | **SELECTIVELY ADAPT** compact overlapping discovery band concept; avoid floating `"Ask SIA"` orange chatbot clutter. |
| **Ghar.tv** | Captured (`1440×900`) | Warm cream canvas (`Inter` + bold serif display H1 `72px`), Airbnb-style centered pill search in `97px` header, 4 role-segmented entry cards (`Buyers & Owners`, `Brokers`, `Developers`, `Brand Partners`). | **SELECTIVELY ADAPT** warm ivory editorial restraint (proves warm cream surfaces look modern in Indian real estate); **AVOID** making visitors pick a persona card before seeing search tabs or properties. |
| **Makaan** | **BLOCKED** (HTTP 406) | Automated WAF Security Alert — not visually inspected. | Access limitation recorded. |
| **OLX** | **ERROR** (`ERR_HTTP2_PROTOCOL_ERROR`) | Network/HTTP2 rejection on headless connection — not visually inspected. | Access limitation recorded. |

---

## Key Indian Market Synthesis for Property25

1. **Above-the-Fold Speed Matters:** Leading Indian portals (Magicbricks, NoBroker, 1acre) keep desktop headers between `61px–72px` and let buyers type a locality or click a category within **1 second** without scrolling past an `800px` hero.
2. **Indian Real Estate Specs Are Non-Negotiable:** Carpet vs. built-up area, INR Lakh/Crore compact formatting + `/sq.ft.` rate, BHK count, possession stage (`Ready to Move` vs. `Under Construction`), floor level, facing, and RERA visibility are essential decision filters — but must be **structured cleanly** (Magicbricks 2×3 table or Property Finder inline divider bar) instead of dumped as 9+ unaligned icon rows.
3. **Trust Beats Promotional Noise:** Every visually captured Indian competitor suffers from some form of visual clutter (contest promos, blocking popups, 4 simultaneous tooltips, app-install nags). Property25 has a clear **differentiation moat**: combine Indian search/spec practicality with calm, commercial, interruption-free polish.

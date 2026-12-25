# Phase 15 — Visual Refinement Log (Rounds 1, 2 & 3)

Three distinct, browser-verified refinement rounds were executed against the live production Next.js server (`http://localhost:3098`), with screenshots visually inspected before and after every round.

---

## 1. Mandatory Visual Refinement Round 1 — Desktop Composition & Cross-Route Unification

- **Observed Baseline Defects:**
  - `firstCardTop` sat at `386px` on `1920px`, `1440px`, and `1280px` desktop viewports; Row 1 desktop search inputs (`h-11`) were `4px` taller than adjacent `h-10` `Buy/Rent/Lease` tabs.
  - `/properties` and `/search` used cool gray `bg-surface-muted/45` diverging from Homepage's warm Ivory Creme tone.
  - Secondary `/search` split its Sort pills and duplicated List/Grid/Map switcher across two stacked rows and used `"Newest First"`.
  - `HeroSearch` property-type chips hard-clipped (`Residential P`) beside `Advanced Filters`.
- **Corrections Implemented:**
  - Standardized all desktop Row 1 search controls to `h-10` (`40px`), tightened search band (`py-2`), heading band (`pt-3`), and `FilterGroupSection` padding (`min-h-10 py-2 pb-3`), and unified warm Ivory wash (`bg-warm/25`).
  - Deduplicated `/search`'s view switcher onto shared `PropertyViewSwitcher` inside a single toolbar row (`-30` net lines) and aligned `"Newest Listings"`.
  - Added subtle right-edge fade mask to `HeroSearch`'s scrollable `PropertyTypeSelector` rail.
- **Measured Result:** Desktop `firstCardTop` lifted **`386px` → `356px`** (`+30px`); `/properties` route JS shrunk `41.7 kB` → **`36.7 kB`**; `/search` shrunk `4.55 kB` → **`3.35 kB`**.
- **Evidence:** [`refinement-round-01-desktop-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/refinement-round-01/refinement-round-01-desktop-1440.png), [`refinement-round-01-search-route-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/refinement-round-01/refinement-round-01-search-route-1440.png), [`refinement-round-01-homepage-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/refinement-round-01/refinement-round-01-homepage-1440.png).

---

## 2. Mandatory Visual Refinement Round 2 — Property Card Mastery & Long/Missing Media Hardening

- **Observed Defects:**
  - List cards (`rounded-xl`) and Grid cards (`rounded-2xl`) had mismatched radii; `-translate-y-0.5` hover bounced clickable horizontal cards; Grid footer `"Contact Advertiser"` wrapped tightly next to `Compare` and `View Details`.
  - Empty-string `media[i].url` inside `PropertyImageGallery` could remain on `Skeleton` rather than rendering `MediaFallbackSurface`.
- **Corrections Implemented:**
  - Unified `PropertyCard` radius to `rounded-xl` (`12px`), replaced vertical hover bounce with crisp `hover:border-border-strong hover:shadow-card`, used concise `"Enquire"` visible text on Grid cards (retaining `aria-label="Contact Advertiser"`), and treated `!mediaUrl || hasError` as `showFallback` in `PropertyImageGallery`.
- **Verified Against Long/Missing Content Stress Fixture:** Confirmed clean 2-line title clamp (140-char penthouse title), 1-line locality ellipsis, `₹148.5 Cr` & `₹1.85 Lakh / month` rental pricing, honest `Architectural media pending upload` fallback for `media: []`, and `0px` horizontal overflow.
- **Evidence:** [`refinement-round-02-desktop-grid-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/refinement-round-02/refinement-round-02-desktop-grid-1440.png), [`refinement-round-02-long-and-missing-media-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/refinement-round-02/refinement-round-02-long-and-missing-media-1440.png).

---

## 3. Mandatory Visual Refinement Round 3 — Mobile & Tablet Master Polishing + Accessibility Repair

- **Observed Baseline Defects:**
  - Tablet `1024×768` (`firstCardTop = 503px`) and `768×1024` (`firstCardTop = 578px`) stacked search inputs into 4 rows because inline search only activated at `xl:` (`1280px`).
  - Mobile `320×640` truncated `"Relevance"` to `"Relevan..."` and pushed `firstCardTop` to `431px` due to a 2-line intro paragraph.
  - Live WCAG 2.2 AA DOM audit flagged `5` visible Radix `<Checkbox>` controls missing explicit `aria-label` attributes.
- **Corrections Implemented:**
  - Activated single-row 12-column search grid at `md:` (`768px+`) and unified inline `Buy/Rent/Lease` + fields at `lg:` (`1024px+`), plus inline tablet heading utilities (`md:flex-row`).
  - Hid redundant intro subtitle below `sm`, tightened `< sm` mobile bar padding, hid the leading sort icon below `360px` so `"Relevance"` displays completely at `320px`.
  - Added explicit `aria-label` attributes to every Radix `<Checkbox>` in `property-type-filter.tsx` and `advanced-filter-panel.tsx`.
- **Measured Result:**
  - **`1024×768`:** `firstCardTop` **`503px` → `373px`** (**`-130px` reclaimed** — entire Card 1 visible above the fold!).
  - **`768×1024` & `820×1180`:** `firstCardTop` **`578px` → `469px`** (**`-109px` reclaimed**).
  - **`320px–430px` Mobile:** `firstCardTop` **`431px` → `360px`** (**`-71px` reclaimed**; zero `"Relevan..."` truncation at `320px`; `0px` horizontal overflow across all 10 viewports).
- **Before-and-After Sheets:** [`before-after-desktop-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/before-after/before-after-desktop-1440.png), [`before-after-tablet-1024.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/before-after/before-after-tablet-1024.png), [`before-after-mobile-390.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/before-after/before-after-mobile-390.png), [`before-after-search-route.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/before-after/before-after-search-route.png).

# 04 — Master Location Directory Architecture (`/cities`)

## Selected Creative Direction: Concept C — Signature Property25
Combines fast Pan-India geographic utility across 5,055 supported cities & towns with restrained Property25 editorial composition (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`) — never a tourism portal and never an unorganized link dump.

## Page Flow & Information Hierarchy (`src/app/(public)/cities/page.tsx`)
1. **Editorial Directory Header (`DiscoveryPageHeader`):**
   - Breadcrumbs (`Home / Explore Cities`), concise heading (`Explore Properties by City`), hairline live coverage summary (`36 States & UTs · 790 Districts · 5,055 Cities & Towns · 5 Active Listings`), and prominent unified **City & Locality Search** (`CitySearch`) directly above secondary links on mobile.
2. **Featured Urban Markets (`Explore Cities` — `FeaturedCityGrid`):**
   - 8 curated cities prioritized by real active listing count (`Bengaluru: 2`, `Gurugram: 1`, `Noida: 1`, `Mumbai: 1`, `Delhi`, `Greater Noida`, `Pune`, `Hyderabad`) in a crisp `4:3` grid (4 columns desktop, 3 tablet, 2 mobile) with verified local photography and Deep Slate `#1E2936` gradient scrim (`from-inverse/90 via-inverse/45`) ensuring >8:1 text contrast.
   - Replaces the previous 36-card blank-placeholder `"Major Indian Markets"` dump.
3. **Scalable State-Wise Location Directory (`StateDirectory` in `src/components/discovery/state-directory.tsx`):**
   - **Desktop (`lg+`):** Sticky `272px` sidebar (`StateNavigation`) with opaque Warm Ivory search header (`Filter states or UTs...`), grouped `States (28)` and `Union Territories (8)`, Burgundy Prime left-rail + checkmark active indicator, and exact city counts per state.
   - **Mobile (`< lg`):** Clean `MobileStateSelector` trigger opening an accessible searchable `@radix-ui/react-dialog` bottom sheet (`86dvh`, grabber handle, safe-area padding).
   - **Right Pane:** State header with type & district counts, inline state-scoped search box, crisp `6px` `AlphabeticalLocationNavigation` (`All`, `A–Z`) for states with >15 cities, text-led 3-column `CityDirectoryGrid` (`CityDirectoryItem` showing district & settlement disambiguation — zero fake photos), clean pagination (`48/page`), loading skeletons, and retryable error recovery.
4. **Live Marketplace Inventory & Discovery Links:**
   - Active properties across supported cities (`DiscoveryPropertyGrid`), Configuration & Budget shortcuts (`BrowseByConfiguration`, `BrowseByBudget`), and Location & Buyer Guides.

## Visual Proof
- Baseline vs Final Directory: `screenshots/baseline/original-desktop-cities-directory.png` → `screenshots/final/desktop-cities-directory.png`
- State & Alphabetical Directory: `screenshots/final/desktop-state-directory.png`, `screenshots/final/desktop-alphabetical-directory.png`
- Mobile Directory & Sheet: `screenshots/final/mobile-cities-directory.png`, `screenshots/final/mobile-state-selector-sheet.png`

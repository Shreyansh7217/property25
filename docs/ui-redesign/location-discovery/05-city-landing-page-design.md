# 05 — City Landing Page Design (`/cities/[citySlug]`)

## Compact Editorial City Hero & Preselected Search
Implemented in `src/app/(public)/cities/[citySlug]/page.tsx` using `DiscoveryPageHeader` and `CityQuickSearch`:
- **Verified Architectural Photography Framing:** Cities with verified local photography (`public/images/cities/*.jpg` via `resolveCityImage`) display a compact framed `16:9` architectural card alongside the city title, state, district, and live listing/locality metrics (fixing singular/plural `"1 Locality"`). Tier-2/tier-3 towns without local photographs (e.g., `/cities/shimla`, `/cities/aurangabad-br`) render a clean typographic architectural header with zero empty photo boxes.
- **Preselected City Quick Search (`CityQuickSearch`):** Embedded immediately inside the compact hero with Burgundy Prime active intent tabs (`Buy`, `Rent`, `New Projects`, `Commercial`, `PG / Co-living`, `Plots / Land`), custom-chevron selects (`appearance-none` + `ChevronDown`), city-scoped locality dropdown, BHK chips (strictly hidden on Commercial/Plots/PG), and immediate `startNavigationProgress()` routing to `/search?intent=...&city=<City>&...`.
- **Removed Duplicate Clutter:** Eliminated the redundant 6-card `"Browse by Intent"` block that duplicated `CityQuickSearch`'s tabs right below the hero.

## City Marketplace Sections (Strictly Data-Driven)
1. **Explore Property Types in `<City>`:** 8 clean icon-led category tiles (`Apartments`, `Independent Houses`, `Builder Floors`, `Villas`, `Plots & Land`, `Commercial Offices`, `Shops & Retail`, `PG & Co-living`) showing real active listing counts where `> 0` (`Apartments: 2 active listings` on Bengaluru) and linking directly to filtered city search.
2. **Active Properties in `<City>`:** Uses production `PropertyCard` (`DiscoveryPropertyGrid`). Alias resolution fix restored live listings on `/cities/bengaluru` (2 active Bangalore properties) and `/cities/gurugram` (1 active Gurgaon property), alongside `/cities/noida` (1) and `/cities/mumbai` (1). Zero-inventory towns show a dignified `DiscoveryEmptyState`.
3. **Observed Asking Price Snapshot (Strictly Conditional):** Shown **only** when active listings exist (`marketSnapshot !== null`). Displays active count, Buy/Rent split, listed sale asking range, and median ₹/sq.ft with explicit disclaimer (`"Listed asking price, not registered deal value"`). Completely omitted on zero-inventory cities like Shimla.
4. **Explore Localities in `<City>` (`LocalitySearch`):** Filterable by active listings, text/PIN search, and A–Z index, plus direct `/localities/compare` shortcut.
5. **Published Projects, Configuration & Budget Discovery, Privacy-Safe `LocationExplorer`, and Truthful Peer Cities:**
   - Separates same-state peers accurately under **`Other Cities in <State>`** (`Other Cities in Karnataka`, `Other Cities in Uttar Pradesh`, `Other Cities in Himachal Pradesh`) instead of mislabeling them as "nearby".

## Visual Proof
- Desktop Bengaluru (with 2 live properties + photo hero): `screenshots/final/desktop-city-bengaluru.png`, `desktop-city-bengaluru-full.png`
- Desktop Noida (with 1 live property + Sector 150 locality): `screenshots/final/desktop-city-noida.png`, `desktop-city-noida-full.png`
- Desktop Shimla (clean typographic header + zero-inventory state): `screenshots/final/desktop-city-empty-shimla.png`
- Mobile Bengaluru (`390×844`): `screenshots/final/mobile-city-bengaluru.png`

# 06 — Locality Discovery & Landing Page Design (`/cities/[citySlug]/[localitySlug]`)

## Geographic Continuity & Breadcrumb Hierarchy
Locality pages (`src/app/(public)/cities/[citySlug]/[localitySlug]/page.tsx`) sit cleanly inside the real navigable geographic hierarchy:
- **Breadcrumbs:** `Home / Cities / <City> / <Locality>` — every parent link points to a live canonical route, never to non-existent doorway pages.
- **Locality Header:** Displays district/city/state eyebrow, `<Locality>, <City>` title, truthful PIN & active listing summary, `Compare Locality` + Burgundy Prime `Explore Properties` CTAs, and `CityQuickSearch` preselected to `defaultLocality={locality.name}` so customers immediately search within that locality without losing city context.

## Key Phase 20 Locality Improvements (`src/components/locality/locality-intelligence-client.tsx`)
1. **Consolidated Zero-Inventory Empty State:** Eliminated the baseline visual defect (`original-desktop-locality.png`) where zero-inventory localities displayed two stacked redundant `"No published properties are currently available"` boxes back-to-back. `LocalityInventorySnapshot` now renders strictly when `market.inventory.totalActive > 0`, leaving a single clean, actionable recovery card under `#locality-listings` (`duplicateEmptyCount: 1` verified live on `/cities/noida/sector-150-noida`).
2. **Active-Section Sticky Intelligence Bar:** Added `IntersectionObserver` tracking to the sticky locality nav (`Properties`, `Neighborhood Map`, `Sale Insights`, `Rental Insights`, `Connectivity & POIs`, `New Projects`, `Nearby & Compare`) highlighting the active section in Burgundy Prime tint (`bg-primary-subtle text-primary`).
3. **Alias-Aware Locality Property Resolution (`src/modules/locality/service.ts`):** Included active city aliases (`getVerifiedCityAliasVariants`) in `getLocalityIntelligenceBySlugs()` so localities under canonical `Gurugram` or `Bengaluru` match properties stored under `Gurgaon` or `Bangalore`.
4. **Preserved Truthful Intelligence Modules:** Privacy-safe `LocalityInteractiveMap`, category-separated `LocalityMarketInsightsSection`, transparent `LocalityConnectivitySection` (never inventing transit times or ratings when POI feeds are unconfigured), sibling locality comparison cards (`/localities/compare`), and `BreadcrumbList` + `Place` JSON-LD all remain 100% intact.

## Visual Proof
- Baseline vs Final Locality Desktop: `screenshots/baseline/original-desktop-locality.png` → `screenshots/final/desktop-locality-sector150.png` & `desktop-locality-sector150-full.png`
- Final Locality Mobile (`390×844`): `screenshots/final/mobile-locality-sector150.png`

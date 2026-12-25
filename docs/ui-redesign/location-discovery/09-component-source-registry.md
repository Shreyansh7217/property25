# 09 — Component Source Registry & Reuse (Prompt 20)

## Exact Evaluated Component Sources & Reuse Strategy
All primitives were reused from Property25's already-installed Radix UI & Tailwind 3.4 design system — **zero new npm packages installed** (`103 kB` shared First Load JS unchanged):

| Reference Pattern | Source Inspected | Production Implementation in Property25 |
|---|---|---|
| Accessible Combobox / Command Autocomplete | `https://ui.shadcn.com/docs/components/command`, `https://ui.shadcn.com/docs/components/combobox` | Upgraded `CitySearch` in `src/components/discovery/city-discovery-ui.tsx` (`role="combobox"`, `aria-controls`, `aria-expanded`, `role="listbox"`, `role="option"`, `AbortController`, `<mark>` highlighting, `role="alert"` retry recovery). |
| Mobile Sheet / Dialog Drawer | `https://ui.shadcn.com/docs/components/sheet` (backed by `@radix-ui/react-dialog`) | `MobileStateSelector` in `src/components/discovery/state-directory.tsx` (`@radix-ui/react-dialog` `86dvh` bottom sheet with drag handle, search filter, grouped States/UTs, and `safe-area-inset-bottom`). |
| Tabs & Segmented Controls | `https://ui.shadcn.com/docs/components/tabs` | `CityQuickSearch` intent tabs & `LocalitySearch` inventory filter tabs (`src/components/discovery/city-discovery-ui.tsx`). |
| Breadcrumbs & Skeletons | `https://ui.shadcn.com/docs/components/breadcrumb`, `https://ui.shadcn.com/docs/components/skeleton` | `DiscoveryBreadcrumb` & route-accurate `DiscoverySkeleton` (`cities`, `city`, `locality` variants with `motion-reduce:animate-none`) in `src/components/discovery/discovery-primitives.tsx`. |

## New & Upgraded Production Files (Phase 20)
| File | Status | Purpose |
|---|---|---|
| `src/components/discovery/state-directory.tsx` | **NEW** | Exports `StateDirectory`, `StateNavigation`, `MobileStateSelector`, `AlphabeticalLocationNavigation`, `CityDirectoryGrid`, `CityDirectoryItem`. |
| `tests/phase20-location-discovery.test.tsx` | **NEW** | 4 comprehensive unit/integration tests covering alias normalization, unified `CitySearch`, `StateDirectory` duplicate disambiguation & mobile sheet, `CityCard` photo fallback, and route skeletons. |
| `src/lib/locations/normalization.ts` | **UPGRADED** | Added `getVerifiedCityAliasVariants()` for symmetric Indian city alias expansion. |
| `src/modules/properties/service.ts` | **UPGRADED** | Alias-aware city matching inside `searchActiveProperties()`. |
| `src/modules/search/query-compiler.ts` | **UPGRADED** | Alias-aware city matching inside `compilePropertySearchWhere()`. |
| `src/modules/locality/service.ts` | **UPGRADED** | Alias-aware city matching inside `getLocalityIntelligenceBySlugs()`. |
| `src/modules/discovery/service.ts` | **UPGRADED** | Alias-aware active counts, 36-region `statesDirectory` SSR hydration, photo-curated `featuredCities`, `sameStateCities`, and conditional `marketSnapshot`. |
| `src/components/discovery/city-discovery-ui.tsx` | **UPGRADED** | Unified `/api/locations/suggest` `CitySearch`, refined `4:3` `CityCard` & 4-col `FeaturedCityGrid`, custom-chevron `CityQuickSearch`, and palette-aligned `LocalityCard`/`LocalitySearch`. |
| `src/components/discovery/discovery-primitives.tsx` | **UPGRADED** | Editorial `DiscoveryPageHeader` with `16:9` local city photo frame & `#1E2936` scrim, mobile-first search placement, and route-accurate `DiscoverySkeleton`. |
| `src/components/discovery/location-explorer.tsx` | **UPGRADED** | Harmonized `LocationExplorer` and grid-based `RelatedLocations` with `startNavigationProgress()`. |
| `src/components/discovery/category-and-browse-ui.tsx` | **UPGRADED** | Harmonized `BrowseByConfiguration` and `BrowseByBudget` to Property25 locked palette tokens. |
| `src/components/locality/locality-intelligence-client.tsx` | **UPGRADED** | Consolidated duplicate zero-inventory empty state and added IntersectionObserver active-section highlight. |
| `src/components/navigation/responsive-navigation.tsx` | **UPGRADED** | Global header `CitySelector` route synchronization on `/cities/[citySlug]` and `/cities/[citySlug]/[localitySlug]`. |
| `src/app/(public)/cities/page.tsx` | **UPGRADED** | Complete Location Directory with `StateDirectory` and `BreadcrumbList` + `ItemList` JSON-LD. |
| `src/app/(public)/cities/[citySlug]/page.tsx` | **UPGRADED** | Complete City Landing Page with compact photo hero, 8 category tiles, asking-price snapshot, `Other Cities in <State>`, and `BreadcrumbList` + `ItemList` JSON-LD. |
| `src/app/(public)/cities/[citySlug]/[localitySlug]/page.tsx` | **UPGRADED** | Aligned `max-w-[1360px]` container and Burgundy Prime primary CTA. |

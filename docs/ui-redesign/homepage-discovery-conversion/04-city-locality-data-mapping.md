# 04 — City, Locality & Category Data Mapping (Phase 09)

## 1. Live Data Sources Audited
- **Categories:** `getActiveCategories()` (`src/modules/taxonomy/service.ts`) + published CMS `CATEGORY_SHOWCASE` (`resolveHomepageShowcases`) + `resolveCategoryImage()`. Live DB currently serves 6 active categories (`Residential`, `Commercial`, `PG / Co-living`, `Coworking`, `Land / Plots`, `Industrial`).
- **Cities:** `searchCities("", { popularOnly: true, includeRegions: true, limit: 12 })` (`src/modules/locations/service.ts`), `getActiveCityListingCounts()` (`src/app/(public)/page.tsx` — live count over `buildPublicActivePropertyWhere()`), and `getPanIndiaLocationCoverage()` (`5,055` active cities/towns across `36` states & UTs).
- **Localities:** `getPopularLocalities(undefined, 8)` (`src/modules/locations/service.ts`). Live DB currently surfaces 5 active localities with real live listings (`Panathur`, `Whitefield`, `Sector 42`, `Worli`, `Sector 43`).

## 2. Alias Normalization & Verified Photography Mapping
During baseline visual inspection (`before-cities-desktop-1440.png`), two data-presentation issues were uncovered and resolved without modifying database schemas:
1. **Alias Count Mismatch Fixed:** Live properties stored `"Bangalore"` and `"Gurgaon"`, while canonical city records used `"Bengaluru"` and `"Gurugram"`. `resolveCityListingCount()` now aggregates canonical names, slugs, and `item.aliases` (`CITY_COUNT_ALIASES`), surfacing accurate live counts (`Bengaluru: 2 Active Listings`, `Gurugram: 1 Active Listing`, `Noida: 1 Active Listing`, `Mumbai: 1 Active Listing`).
2. **Missing-Photo City Prioritization:** Live `popularCities` included `Ghaziabad` and `Faridabad` (which have no local cityscape photography) ahead of `Bengaluru` and `Pune` (which have real photography and active inventory). `PopularLocalitiesSection` now prioritizes cities with verified imagery and active inventory for the 7 visual skyline slots (`Bengaluru`, `Gurugram`, `Noida`, `Mumbai`, `Delhi`, `Greater Noida`, `Pune`), while keeping all `5,055` locations accessible via `/cities`.

## 3. Missing-Data & Truthfulness Handling
- **Zero fabricated metrics:** No average locality prices, appreciation percentages, rental yields, connectivity ratings, or fake popularity badges are generated.
- **No-photo city fallback:** Any city card without a verified image renders a clean White/Slate typographic `CityDiscoveryCard` rather than smearing a dark gradient over a placeholder box.
- **Empty locality/project/FAQ suppression:** `NeighborhoodDiscoverySection`, `NewResidentialProjectsSection`, and `HomepageFaqSection` omit cleanly when their live dataset is empty.

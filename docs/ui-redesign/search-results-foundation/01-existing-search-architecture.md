# 01 — Existing Search Architecture Audit (Phase 11)

## 1. Public Search Results Routes
Property25 operates two live public search routes backed by PostgreSQL/Prisma and Next.js 15 App Router SSR (`export const dynamic = "force-dynamic"`):

| Route | Source File | Primary Entry Points | State & Data Flow |
|---|---|---|---|
| `/properties` | [page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/(public)/properties/page.tsx) → [advanced-search-workspace.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/advanced-search-workspace.tsx) | Homepage `HeroSearch` (`buy`, `rent`, `commercial`, `pg`, `plots`), Homepage Categories, `CuratedPropertiesExplorer`, Mega Menu advanced links, `/search` `"Advanced Filters"` | Initial SSR `executeAdvancedPropertySearch(parsed.filters)` + client-side `GET /api/search/properties` & `GET /api/search/filters` with `window.history.pushState` + `popstate` sync |
| `/search` | [page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/(public)/search/page.tsx) → [search-results-grid-client.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/search-results-grid-client.tsx) | Mega Menu intent links, `HeroSearch` `intent=projects`, Popular Localities links, SEO location URLs | Pure SSR `searchActiveProperties(filters)` / `searchActiveProjects(...)` + URL-linked sorting, filter removal, pagination + client `List / Grid / Map` switcher |

Loading & error boundaries exist at `src/app/(public)/properties/{loading,error}.tsx` and `src/app/(public)/search/{loading,error}.tsx`.

## 2. Search Parameter & Filter Contract
- **Parser & Serializer (`/properties`):** [search-config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/validations/search-config.ts) (`parseAdvancedSearchUrl`, `serializeAdvancedSearchUrl`) validates:
  - **Taxonomy:** `purpose` (`buy` | `rent` | `lease`), `category`, `type`, `types`
  - **Location:** `state`, `district`, `region`, `city`, `localities`, `subLocality`, `q`
  - **Core Filters:** `minPrice`, `maxPrice`, `bhk`, `areaMetric`, `areaUnit`, `minArea`, `maxArea`, `furnishing`, `possession`, `availableFrom`, `age`, `floor`, `bathrooms`, `parkingSpaces`, `facing`, `ownershipType`, `depositMax`, `roadWidthMinFt`, `pgGender`, `pgSharing`, `foodIncluded`, `acAvailable`, `wifiAvailable`, `workstationsMin`, `cabinsMin`, `amenities`, `postedBy`, `verifiedOnly`, `featuredOnly`, `hasPhotos`, `hasVideos`, `recentlyPostedDays`, and `dyn_*` dynamic attributes
  - **Geo & Presentation:** `bounds`, `polygon`, `lat`, `lng`, `radiusKm`, `view` (`list` | `grid` | `map`), `sort` (`relevance` | `newest` | `price_asc` | `price_desc` | `area_asc` | `area_desc`), `page`, `pageSize` (default `12`, max `40`).
- **Intent Parser (`/search`):** `parseSearchUrlParams` / `buildSearchQueryString` in `src/validations/search.ts` handles `intent` (`buy` | `rent` | `projects` | `commercial` | `pg` | `plots`), `city`, `locality`, `propertyType`, `bhk`, `minPrice`, `maxPrice`, `status`, `sharing`, `listedBy`, `sort` (`RELEVANCE`, `NEWEST`, `PRICE_ASC`, `PRICE_DESC`, `AREA_DESC`, `AREA_ASC`), `page`.

## 3. Existing Integrated Workflows Preserved
- **Pan-India Location Autocomplete:** [location-autocomplete.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/location-autocomplete.tsx) (`GET /api/locations/autocomplete`, alias resolution e.g. `Gurgaon → Gurugram`, regions, cities, districts, states, localities, projects).
- **Wishlist Persistence:** Authenticated `POST /api/account/saved-properties` & `DELETE /api/account/saved-properties/[id]`, unauthenticated redirect to `/login?redirectTo=...`.
- **Contact & Enquiry Entry:** [card-contact-modal.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/card-contact-modal.tsx) posting to `POST /api/enquiries` with explicit consent and zero phone exposure.
- **Anonymous Property Compare Tray:** [property-compare.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-compare.tsx) synced via `CompareProvider` (`max 4` listings).
- **Interactive Map View:** Lazy-loaded `SearchMapView` (`src/components/search/search-map-view.tsx`) with honest synchronous fallback when `0` geocoded listings exist.
- **SEO & CMS Overrides:** `resolveAdvancedSearchSeoMetadata`, `getPublishedSearchPageConfig`, `getPublishedSeoLocationMetadata`, FAQ JSON-LD, and `locationHeadings` / `categoryDescriptions`.
- **Live Local DB Snapshot:** `5` active residential sale listings across Gurgaon (`1`), Noida (`1`), Bangalore (`2`), and Mumbai (`1`), and `0` active rental/commercial/project records.

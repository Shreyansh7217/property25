# 02 — Location Route & API Inventory (Prompt 20)

## Preserved Public Geographic Routes
Every existing public location route and query contract was preserved without breaking bookmarked or shared URLs:

| Route | Implementation File | Status & Role |
|---|---|---|
| `/cities` | `src/app/(public)/cities/page.tsx` | Master Pan-India Location Directory (`force-dynamic`), Featured Cities, 36-Region State Directory, and unified City & Locality search. |
| `/cities` (loading) | `src/app/(public)/cities/loading.tsx` | Route-accurate `DiscoverySkeleton` (`variant="cities"`). |
| `/cities/[citySlug]` | `src/app/(public)/cities/[citySlug]/page.tsx` | City Landing Page (`slug`, `name`, or verified alias resolution), compact hero, city-scoped search, categories, active inventory, truthful asking-price snapshot, localities, and same-state peer cities. |
| `/cities/[citySlug]` (loading / 404) | `loading.tsx`, `not-found.tsx` | Route-accurate `DiscoverySkeleton` (`variant="city"`) and dignified `City not found` recovery page. |
| `/cities/[citySlug]/[localitySlug]` | `src/app/(public)/cities/[citySlug]/[localitySlug]/page.tsx` | Locality Landing & Intelligence Page (`BreadcrumbList` + `Place` JSON-LD, consolidated empty state, neighborhood map, market insights, connectivity/POIs). |
| `/cities/[citySlug]/[localitySlug]` (loading / 404 / error) | `loading.tsx`, `not-found.tsx`, `error.tsx` | Dedicated `variant="locality"` skeleton, `Locality not found`, and error recovery boundary. |
| `/localities/compare` | `src/app/(public)/localities/compare/` | Preserved side-by-side locality comparison destination linked from locality headers and `LocalitySearch`. |
| `/search` & `/properties` | `src/app/(public)/search/page.tsx`, `properties/` | Preserved full property search destinations receiving `intent`, `city`, `locality`, `propertyType`, `bhk`, `minPrice`, `maxPrice`, and `region`. |

## Reused Existing Geographic API Endpoints (Zero New APIs Created)
- `GET /api/locations/states` (`src/app/api/locations/states/route.ts`) — 28 States + 8 Union Territories with city & district counts.
- `GET /api/locations/cities` (`src/app/api/locations/cities/route.ts`) — Paginated Pan-India city/town search (`q`, `stateId`, `stateCode`, `districtId`, `page`, `limit`, `includeRegions`).
- `GET /api/locations/suggest` (`src/app/api/locations/suggest/route.ts`) — Unified autocomplete across Cities, Aliases, Localities, Sub-Localities, Districts, States, and Projects.
- `GET /api/locations/localities`, `/api/locations/districts`, `/api/locations/hierarchy`, `/api/locations/resolve`, `/api/localities/intelligence` — Preserved 100% untouched.

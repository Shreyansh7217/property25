# 06 — Search State & Route Mapping (Phase 11)

## 1. Dual Route & Canonical URL Synchronization
Property25 preserves both public search routes without breaking existing links, bookmarks, or SEO canonicals:

| Route | Source of Truth | URL Parameters Preserved | Browser History Sync |
|---|---|---|---|
| `/properties` | `parseAdvancedSearchUrl` + `serializeAdvancedSearchUrl` (`src/validations/search-config.ts`) | `purpose`, `category`, `type`, `types`, `state`, `district`, `region`, `city`, `localities`, `subLocality`, `q`, `minPrice`, `maxPrice`, `bhk`, `areaMetric`, `areaUnit`, `minArea`, `maxArea`, `furnishing`, `possession`, `availableFrom`, `age`, `floor`, `bathrooms`, `parkingSpaces`, `facing`, `ownershipType`, `depositMax`, `roadWidthMinFt`, `pgGender`, `pgSharing`, `foodIncluded`, `acAvailable`, `wifiAvailable`, `workstationsMin`, `cabinsMin`, `amenities`, `postedBy`, `verifiedOnly`, `featuredOnly`, `hasPhotos`, `hasVideos`, `recentlyPostedDays`, `dyn_*`, `bounds`, `polygon`, `lat`, `lng`, `radiusKm`, `view`, `sort`, `page`, `pageSize` | `window.history.pushState` on client filter/sort/page changes + `window.addEventListener("popstate", ...)` restoring full parsed filter state & view mode without loops (`isPopStateUpdateRef`) |
| `/search` | `parseSearchUrlParams` + `buildSearchQueryString` (`src/validations/search.ts`) | `intent`, `state`, `district`, `city`, `locality`, `propertyType`, `minPrice`, `maxPrice`, `bhk`, `status`, `sharing`, `listedBy`, `reraVerifiedOnly`, `sort`, `page` | Full SSR URL navigation via `<Link>` for sort, chip removal, and pagination |

## 2. Entry Points Mapped
- **Homepage `HeroSearch`:** Navigates via `serializeAdvancedSearchUrl(..., "/properties")` for `buy`, `rent`, `commercial`, `pg`, `plots`, and `/search?intent=projects` for `projects`.
- **Homepage Category Cards:** Navigate to `/properties?category=<slug>`.
- **Homepage Locality & City Discovery:** Navigate to `/search?intent=buy&city=<city>&locality=<locality>` and `/cities/<citySlug>` / `/properties?city=<slug>`.
- **Global Header Mega Menu:** Preserves all `/search?intent=...` and `/properties?...` links.
- **Global Header City Selector:** Updates active `city` query parameter seamlessly via `cityChangeHref`.

## 3. Preservation Guarantees Verified
1. **Taxonomy Pruning:** Switching `purpose` or `category` fetches `GET /api/search/filters` and runs `pruneIncompatibleFilters` (e.g., switching `Residential → Land & Plots` clears `bhk` with a dismissible notice) — incompatible criteria are never silently retained.
2. **Sorting Preservation:** Server-side sorting (`relevance`, `newest`, `price_asc`, `price_desc`, `area_asc`, `area_desc`) resets `page` to `1` while keeping all active filters and location intact.
3. **Pagination Preservation:** Clicking page `N` updates `page=N` while preserving active filters, location, and sort order, and scrolls smoothly to `resultsTopRef`.
4. **View Mode Persistence:** Toggling `List ↔ Grid` persists to `window.localStorage` (`bhumisetu_results_view`) with zero unnecessary network refetches.
5. **Refresh & Back/Forward:** Refreshing any filtered `/properties?...` URL re-runs SSR `executeAdvancedPropertySearch` identically; opening a PDP (`/property/[slug]`) and clicking browser Back restores exact filters, sort, and view mode.
6. **Staged Mobile Drafts:** Mobile bottom Filter Sheet edits `mobileDraftFilters` in isolation; tapping `Cancel` discards changes while `Apply Filters` commits to live search state with `page: 1`.

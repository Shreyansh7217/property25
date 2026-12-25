# Phase 15 — Complete Search State Integration & Navigation Architecture

All search inputs, location selections, taxonomy switches, sidebar filters, mobile draft filters, active filter chips, sorting, pagination, view modes, and scroll offsets synchronize through one authoritative URL + client pipeline (`src/validations/search-config.ts` + `src/components/search/advanced-search-workspace.tsx`).

---

## 1. End-to-End State Synchronization Map

| Surface / Control | State Ownership | URL Param(s) | Preservation Rules |
|---|---|---|---|
| **Homepage `HeroSearch` (`/` → `/properties` or `/search`)** | Serializes via `serializeAdvancedSearchUrl` / `buildSearchQueryString` | `purpose`, `category`, `city`, `localities`, `minPrice`, `maxPrice`, `bhk`, `types` | Hands off clean SSR-hydrated URL; zero duplicate client search fetch on landing (`initialSearchApiCalls = 0`) |
| **Desktop & Mobile Location Search** | `MarketplaceLocationAutocomplete` + `MobileSearchOverlay` | `state`, `district`, `region`, `city`, `localities`, `q` | Changing city clears stale localities with an explicit dismissible notice while preserving compatible budget/BHK/sort |
| **Taxonomy Purpose & Category Tabs** | `switchTaxonomyScope` + `pruneIncompatibleFilters` | `purpose`, `category`, `type` | Prunes incompatible attributes (e.g. BHK on Plots) cleanly and notifies user via `role="status"` banner |
| **Desktop Filter Sidebar & Mobile Draft Drawer** | Live state on desktop; isolated `mobileDraftFilters` on mobile (`Cancel` leaves active filters intact) | `types`, `minPrice`, `maxPrice`, `bhk`, `minArea`, `maxArea`, `furnishing`, `possession`, `postedBy`, `amenities`, `verifiedOnly`, `featuredOnly`, `hasPhotos`, `hasVideos` | Any filter change resets `page` to `1` and preserves active `sort`, `pageSize`, and `view` |
| **Active Filter Chips (`ActiveFilterChips`)** | Derived 1:1 from `filters` | Individual param removal via `clearFilterChip` | Removing a chip resets `page` to `1`; `Clear all` restores clean baseline |
| **Sorting (`PropertySortControl` & `MobileSortSheet`)** | `filters.sort` (6 server-backed options) | `sort` (omitted when default `relevance`) | Resets `page` to `1`; preserves all active filters, `pageSize`, and `view`; ignores stale out-of-order responses |
| **Pagination (`PropertyPagination`)** | `filters.page`, `filters.pageSize` | `page` (omitted when `1`), `pageSize` (omitted when default `12`) | Invalid `?page=abc` clamps to `1`; out-of-range `?page=99` shows `Go to Page 1` recovery; preserves all filters/sort/view |
| **View Switcher (`List / Grid / Map`)** | `viewMode` + `showMapView` + `bhumisetu_results_view` (`localStorage`) | `?view=grid` / `?view=map` via `window.history.replaceState` | **Zero redundant `/api/search/properties` requests** on List ↔ Grid switch; synced on `popstate` and refresh |
| **PDP Navigation & Scroll Restoration** | `src/lib/search/scroll-restoration.ts` (`sessionStorage`, 15 min TTL) | Keyed by exact `${pathname}${search}` | Captures `window.scrollY` on `/property/[slug]` click and restores browsing position on Browser Back |

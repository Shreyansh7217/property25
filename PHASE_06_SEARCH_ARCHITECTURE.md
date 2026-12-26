# Phase 06 — Search architecture

For developers. `/properties` and `/search` now run the same search code; `/search` turns old link formats into the current ones.

| Step | Where |
|---|---|
| Read the address | [search-config.ts](src/validations/search-config.ts); bad values are dropped with a message by [salvage.ts](src/validations/salvage.ts) |
| Old `/search` links | [legacy-search-url.ts](src/lib/search/legacy-search-url.ts) |
| Page | [property-search-page.tsx](src/components/search/property-search-page.tsx) |
| Filters, sort, chips, list/grid/map | [advanced-search-workspace.tsx](src/components/search/advanced-search-workspace.tsx) |
| No results: which filter to drop | [search-alternatives.tsx](src/components/search/search-alternatives.tsx) |

## Rules

- **The address is the state.** Back, forward, reload and shared links all give the same results.
- An unknown city gives zero results and says so. It is never widened to all of India.
- Area and radius searches use the public centre of a place, not a listing's private coordinates.
- Pages with extra filters, or beyond page 1, are `noindex` and point to the plain page. Rent and sale searches in a city have their own titles.

## Not built

| Item | Why |
|---|---|
| Count beside each filter option | needs one database count per option |
| "Recently updated" sort | the stored date also changes with internal edits |
| Exact 6+ BHK | the search data stops at "5 or more", so 6+ shows 5+ |

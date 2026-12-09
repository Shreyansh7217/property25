# Advanced Property Search Architecture (Prompt 06)

## 1. System Overview

The `/properties` search experience connects four validated layers cleanly backed by PostgreSQL:

1. **URL & Zod Input Contract** (`src/validations/search-config.ts`): Parses multi-value URL search parameters (`parseAdvancedSearchUrl`) and canonicalizes active filter states into shareable URLs (`serializeAdvancedSearchUrl`). Rejects malformed ranges (`minPrice > maxPrice`, `minArea > maxArea`), invalid sort keys, and unsafe XSS patterns.
2. **Taxonomy-Aware Filter Resolver** (`src/modules/search/filter-resolver.ts`, `src/lib/search/prune-filters.ts`): Derives context-appropriate filters from PostgreSQL (`ListingPurpose`, `PropertyCategoryDefinition`, `PropertyTypeDefinition`, `PropertyTypeField`, `PropertyAmenity`) layered with admin-published overrides in `SearchFilterConfiguration`. Draft configurations (`isPublished = false` or `hasUnpublishedDraft = true`) remain isolated from public APIs.
3. **Parameterized Query Compiler & Location Resolver** (`src/modules/search/query-compiler.ts`, `src/modules/search/service.ts`):
   - Resolves aliases (e.g., `Gurgaon` -> `Gurugram`, `Bangalore` -> `Bengaluru`) and multi-city regions (`Delhi NCR` -> `Delhi`, `Gurugram`, `Noida`, `Greater Noida`, `Faridabad`, `Ghaziabad`).
   - Validates locality-inside-city membership (`Whitefield` inside `Gurugram` fails validation with HTTP `400` in strict API mode).
   - Normalizes area units (`SQFT`, `SQYD`, `SQMT`, `ACRE`) into Sq. Ft. (`AREA_TO_SQFT_MULTIPLIER`) against the active area metric (`carpet`, `built_up`, `super_built_up`, `plot`).
   - Compiles whitelisted JSON path clauses (`dynamicAttributes`) for active filterable taxonomy fields and whitelisted `OrderBy` arrays (`relevance`, `newest`, `price_asc`, `price_desc`, `area_desc`, `area_asc`) with deterministic `id` tie-breakers.
   - Accepts optional bounding-box / coordinate prep parameters (`bounds`, `lat`, `lng`, `radiusKm`) for Phase 14 map search readiness.
4. **Search UI, Presets, Saved Searches & Admin Studio**:
   - Public workspace: `src/components/search/advanced-search-workspace.tsx`, `src/components/search/advanced-filter-panel.tsx`, `src/components/search/active-filter-chips.tsx`, `src/components/search/saved-searches-control.tsx`, plus homepage integration in `src/components/search/hero-search.tsx`.
   - Admin Studio: `/admin/search/filters` (`SearchFiltersConsole`) and `/admin/website/search` (`SearchPageCmsEditor`) plus tab in `/admin/cms`.

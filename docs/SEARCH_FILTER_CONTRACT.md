# Search & Filter Integration Contract (Prompt 05 -> Prompt 06)

## Overview

This document defines the canonical URL parameters, taxonomy resolution contracts, dynamic field filter hooks, and location resolution interfaces built in Prompt 05 for direct consumption by Prompt 06 (Advanced Search & Multi-Faceted Filtering) and Prompt 09 (Property Posting).

---

## 1. Canonical Public Discovery URL Conventions

### Taxonomy & Location Browse Route (`/properties`)

Validated via `propertyDiscoveryQuerySchema` and generated via `buildPropertyDiscoveryUrl` in `src/validations/search.ts`:

```text
/properties?purpose=rent&category=pg-coliving&type=boys-pg&city=gurugram
/properties?purpose=buy&category=residential&region=delhi-ncr
```

Query parameters:

| Parameter | Type / Format | Example | Notes |
|---|---|---|---|
| `purpose` | `"buy" \| "rent" \| "lease"` | `rent` | Maps to `ListingPurpose.code` |
| `category` | Lowercase hyphenated slug | `pg-coliving` | Maps to `PropertyCategoryDefinition.slug` |
| `type` | Lowercase hyphenated slug or code | `boys-pg` | Maps to `PropertyTypeDefinition.slug` |
| `region` | Lowercase slug | `delhi-ncr` | Expands to constituent `City` IDs via `SearchRegionCity` |
| `city` | Canonical slug or alias | `gurugram` / `gurgaon` | Resolved through `resolveLocation()` to canonical `City` |
| `locality` | Canonical slug or alias | `golf-course-road-gurugram` | Scoped to resolved city when both exist |
| `subLocality` | Canonical slug | `dlf-phase-5` | Optional micro-market scope |
| `minBudget` / `maxBudget` | Non-negative integer (INR) | `25000` | Prompt 06 filter extension hook |
| `bhk` | Array of integers (1–10) | `2,3` | Prompt 06 residential filter hook |
| `minAreaSqft` / `maxAreaSqft` | Positive number | `1200` | Prompt 06 area filter hook |
| `furnishing` | `UNFURNISHED \| SEMI_FURNISHED \| FULLY_FURNISHED` | `SEMI_FURNISHED` | Matches `FurnishingStatus` enum |
| `possession` | `READY_TO_MOVE \| UNDER_CONSTRUCTION \| NEW_LAUNCH` | `READY_TO_MOVE` | Matches `PossessionStatus` enum |
| `amenities` | Array of strings (max 25) | `lift,power-backup` | Prompt 06 amenity filter hook |
| `page` / `pageSize` | Positive integers | `1` / `12` | Pagination bounds (`pageSize` 1–50) |

### Legacy / Active Search Results Route (`/search`)

Validated via `parseSearchParamsToFilters` (`propertySearchFilterSchema`):

- `/search?intent=buy&city=Gurugram&type=APARTMENT`
- `/search?intent=rent&city=Bengaluru&locality=Indiranagar`
- `/search?intent=projects` (developer New Projects entry point)

`CategoryDiscoveryBrowser` (`/properties`) bridges both routes cleanly via its `"Continue to Search"` action (`buildSearchPageUrl`).

---

## 2. Authoritative Service Contracts for Prompt 06

### Taxonomy Contracts (`src/modules/taxonomy/service.ts`)

- `getActiveCategories()`: Returns visible `ACTIVE` categories sorted by `displayOrder`, each with allowed `ListingPurpose` rules, subtype count, and `supportsNewProjects`.
- `getPropertyTypes({ category?, purpose? })`: Returns `ACTIVE` + visible subtypes matching primary `categoryId` OR `PropertyTypeCategoryContext`, filtered by allowed `ListingPurpose`.
- `getAllowedPurposes()`: Returns enabled `ListingPurpose` entries ordered by `displayOrder`.
- `getPropertyFieldSchema(propertyTypeIdOrSlug, purposeCode?, contextValues?)` (aliased as `getPropertyFields`): Returns resolved fields (`ResolvedPropertyField[]`), `isFilterable` / `isSearchable` flags, option lists, `currentlyVisible` status, and `schemaVersion`.

### Location Contracts (`src/modules/locations/service.ts`)

- `resolveLocation(query)`: Resolves an alias, city, search region, or locality string to its canonical IDs and constituent `City` list (expanding `SearchRegion` such as `Delhi NCR` into `[delhi, gurugram, noida, greater-noida]`).
- `searchCities(options)`: Lists active cities and composite `SearchRegion` entries with metro/tier1 filters.
- `searchLocalities(options)`: Returns active localities filtered by `cityId` or city slug/alias plus optional query text.
- `searchLocationSuggestions(query, limit)`: Powers `LocationAutocomplete` across Hero Search, `/properties`, and `/search` with debounced alias-aware matches and static fallback when DB is unreachable.

---

## 3. Filtering Guarantees for Prompt 06

1. Only fields marked `isFilterable: true` in `PropertyTypeField` should render in public search filter drawers.
2. `Property.categoryDefinitionId`, `Property.propertyTypeDefinitionId`, `Property.listingPurposeCode`, `Location.cityRefId`, `Location.localityRefId`, and `Location.subLocalityRefId` are all indexed in PostgreSQL so Prompt 06 filter queries stay fast without full-text table scans on free text.
3. Inactive or archived taxonomy nodes and inactive cities/localities are excluded from public selectors and autocomplete while preserving historical property queries.


---

## 4. Prompt 06 Implemented Architecture & Admin Overrides

- Full query and schema runtime implemented across `src/validations/search-config.ts`, `src/modules/search/filter-resolver.ts`, `src/modules/search/query-compiler.ts`, `src/modules/search/service.ts`, `src/modules/search/admin-service.ts`, and `src/modules/search/saved-search-service.ts`.
- Shared `CORE_EQUIVALENT_FIELD_KEYS` prevents duplication between core search filter groups and Prompt 05 dynamic `PropertyFieldDefinition` filters in both live DB and offline modes.
- Detailed parameter reference moved to [SEARCH_QUERY_PARAMETERS.md](./SEARCH_QUERY_PARAMETERS.md) and admin workflow documented in [FILTER_ADMIN_GUIDE.md](./FILTER_ADMIN_GUIDE.md).


## 5. Prompt 07 Results Integration Guarantees

- `/properties` preserves all Prompt 06 URL state across sort changes, Grid/List view switches (`localStorage`), numbered pagination, and browser Back/Forward navigation (`pushState` / `popstate`).
- Property cards read exclusively from sanitized `PropertySummary` projections (`PUBLIC_PROPERTY_INCLUDE`), computing type-specific specs via `resolveCardSpecifications` (`src/lib/property/card-specs.ts`).


## 6. Prompt 09 Real Inventory Visibility Contract

- `searchActiveProperties` and `buildPublicActivePropertyWhere` enforce `status: "ACTIVE"`, `deletedAt: null`, active non-deleted owners, verified organizations (when `organizationId` is set), and `moderationStatus: "APPROVED"` on public gallery photos.
- Any listing in `DRAFT`, `PENDING_MODERATION`, `CHANGES_REQUESTED`, `PAUSED`, `SOLD`, `RENTED`, `REJECTED`, or `ARCHIVED` is automatically excluded from search results immediately upon state transition.

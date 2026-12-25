# Phase 12 — Filter State, URL Serialization & API Mapping

**Core State Modules:**
- `src/components/search/advanced-search-workspace.tsx`
- `src/components/search/filter-helpers.ts`
- `src/lib/search/url-state.ts`
- `src/lib/search/prune-filters.ts`
- `src/app/api/search/properties/route.ts`
- `src/app/api/search/filters/route.ts`

---

## 1. Single Source of Truth Architecture

1. **Canonical Filter State (`filters`):** Held in `AdvancedSearchWorkspace`, initialized synchronously from SSR `initialResult.appliedFilters` (zero hydration mismatch).
2. **Staged Mobile Draft (`mobileDraftFilters`):** Cloned from `filters` whenever the mobile filter drawer opens. Edits mutate ONLY `mobileDraftFilters`; `Cancel` closes without applying; `Clear All` resets only `mobileDraftFilters`; `Apply Filters` commits `mobileDraftFilters` with `page: 1` into `filters`.
3. **Deterministic Active Filter Counter:** `extractActiveFilterChips(filters, filterSchema, locationScope)` is the sole authority for active filter enumeration. `countActiveSearchFilters` equals `activeChips.length`. Every badge—desktop sidebar header, mobile `Filters` trigger, `ACTIVE (N)` chip bar, and mobile drawer `N selected`—reads from this single derivation. Default context values (`purpose=buy`, `category=residential`, `sort=relevance`, `areaMetric=carpet`, `areaUnit=SQFT`, `page=1`) are NEVER counted as active filters.

---

## 2. Query Parameter & API Contract Mapping

| Filter Domain | State Field(s) | URL Parameter(s) | Preservation on `Clear All` |
|---|---|---|---|
| Transaction Purpose | `purpose` | `purpose=buy\|rent\|lease` | **Preserved** |
| Property Category | `category` | `category=<slug>` | **Preserved** |
| Sort Order | `sort` | `sort=relevance\|newest\|price_asc\|price_desc\|area_desc` | **Preserved** |
| View Mode | `view` | `view=list\|grid\|map` | **Preserved** |
| Property Subtypes | `types`, `type` | `types=apartment,villa` / `type=apartment` | Cleared |
| Budget Range | `minPrice`, `maxPrice` | `minPrice=<int>`, `maxPrice=<int>` | Cleared |
| BHK Configuration | `bhk` | `bhk=2,3` | Cleared |
| Area Range & Basis | `areaMetric`, `areaUnit`, `minArea`, `maxArea` | `areaMetric`, `areaUnit`, `minArea`, `maxArea` | Reset to defaults (`carpet`, `SQFT`, `undefined`) |
| Furnishing / Possession / Age / Floor / Facing / Ownership / Posted By | array fields | CSV parameters (`furnishing=semi_furnished`, etc.) | Cleared |
| Numeric Minimums / Maxes | `bathrooms`, `parkingSpaces`, `depositMax`, `roadWidthMinFt`, `workstationsMin`, `cabinsMin` | scalar integer query params | Cleared |
| Quality Flags | `verifiedOnly`, `featuredOnly`, `hasPhotos`, `hasVideos`, `recentlyPostedDays` | boolean/integer params | Cleared |
| Dynamic Attributes | `dynamic` (`Record<string, ...>`) | `dyn_<fieldKey>=...` | Cleared |
| Pagination | `page` | `page=<int>` | Auto-resets to `1` on ANY filter change |

---

## 3. Request Debouncing, Cancellation & Stale Response Protection

- **Input Debounce:** Budget (`minPrice`/`maxPrice`), Area (`minArea`/`maxArea`), and Security Deposit (`depositMax`) numeric text inputs debounce `360ms` locally and block invalid ranges before notifying workspace state.
- **Slider Commit-Only:** Radix sliders update preview visuals via `onValueChange` (`0` API calls during drag) and emit filter changes ONLY via `onValueCommit`.
- **Workspace Execution Debounce (`150ms`):** Rapid discrete filter clicks coalesce cleanly within `150ms`.
- **AbortController + Monotonic Sequence Guard:** Every `/api/search/properties` fetch aborts any prior in-flight `AbortController` and captures `reqId = ++requestCounterRef.current`. If an out-of-order delayed response arrives with `reqId !== requestCounterRef.current`, it is discarded silently (verified by Playwright Journey `T_stale_response_ignored`).
- **Taxonomy Schema Switching (`switchTaxonomyScope`):** Fetches `/api/search/filters` with its own `schemaAbortRef`, sets `schemaLoading` skeleton feedback, prunes incompatible filters via `pruneIncompatibleFilters` (e.g., removing `bhk` when switching `Residential → Commercial` or `possession` when switching `Buy → Rent`), and surfaces a recoverable `schemaError` alert with `Retry Filters` on network failures.
- **History & Refresh Sync:** `window.history.pushState` updates the canonical URL on filter changes; a `popstate` listener parses URL parameters back into `filters` and `mobileDraftFilters` via `isPopStateUpdateRef` without pushing duplicate entries (verified by Journeys `Q` and `R`).

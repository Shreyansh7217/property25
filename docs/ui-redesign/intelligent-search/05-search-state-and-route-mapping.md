# Phase 13 — Search State, Route Mapping & Filter Preservation

**Modules:** `src/components/search/hero-search.tsx`, `src/components/search/advanced-search-workspace.tsx`, `src/lib/search/url-state.ts`, `src/validations/search-config.ts`

---

## 1. Cross-Route Navigation & Canonical Serialization

- **Homepage (`HeroSearch`) → `/properties`:** Serializes `purpose`, `category`, `type`/`types`, `state`, `district`, `region`, canonical `city` slug, `localities`, `minPrice`, `maxPrice`, `bhk`, `possession`, and `pgSharing` via `serializeAdvancedSearchUrl`. Records the submitted search into browser-local Recent Searches (`saveRecentSearch`).
- **Homepage `New Projects` tab → `/search`:** Preserves existing `/search` query semantics via `buildSearchQueryString`.
- **Search Results Refinement (`/properties`):** Updates canonical `filters` state in `AdvancedSearchWorkspace`, pushes clean history entries via `window.history.pushState`, and restores state cleanly on reload or browser Back/Forward (`popstate`).
- **Case-Insensitive City Hydration (Pass 2 Fix):** `matchedPopularCitySlug` matches `filters.city` case-insensitively against `citiesAndRegions` slugs/names so URLs like `/properties?city=Noida` always bind cleanly to the `SelectItem` (`city:noida`) with zero blank dropdown label.

---

## 2. Location Changes & Filter Preservation Rules

| User Action | Preserved Compatible State | Pruned Incompatible State | Customer Communication |
|---|---|---|---|
| Select a **new City / Region / State / District** | `purpose`, `category`, `minPrice`, `maxPrice`, `bhk`, `furnishing`, `possession`, `area*`, `sort`, `view`, advanced filters | Previous city's `localities[]`, stale map `bounds`, `page` reset to `1` | Displays clear `prunedNotice` banner when previous localities were cleared (e.g., `"Updated location to Gurugram — cleared previous localities (Sector 150). Compatible filters preserved."`) |
| Select a **Locality in the SAME city** | All existing filters + existing `localities[]` | Appends unique locality chip (multi-locality search), resets `page=1` | Visible removable chip in `Localities:` strip + `ActiveFilterChips` |
| Select a **Locality in a DIFFERENT city** | All compatible property filters & sort | Switches `city`, clears previous city's `localities[]`, sets new locality | Displays `prunedNotice` explaining previous city's localities were cleared |
| Click **Search across All India** | All compatible property filters & sort | Clears `city`, `region`, `state`, `district`, `localities[]`, `bounds` | Immediately updates results scope to Pan-India |

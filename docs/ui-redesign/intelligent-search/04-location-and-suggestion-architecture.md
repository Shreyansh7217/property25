# Phase 13 — Location & Suggestion Architecture

**Modules:** `src/components/search/search-suggestion-row.tsx`, `src/components/search/location-autocomplete.tsx`, `src/modules/locations/pan-india-queries.ts`

---

## 1. Grouped Suggestion Presentation

Suggestions returned by `/api/locations/suggest` are partitioned deterministically into 4 clean groups while preserving server rank order within every group (empty groups are never rendered):

1. **Cities & Search Regions** (`SEARCH_REGION`, `CITY`) — `Compass` icon, `City` / `Region` badge.
2. **Localities & Sectors** (`LOCALITY`, `SUB_LOCALITY`) — `MapPin` icon, `Locality` / `Sector` badge.
3. **Published Projects** (`PROJECT`) — `Building2` icon, Burgundy-tinted `Project` badge.
4. **Districts & States** (`DISTRICT`, `STATE`) — `Landmark` icon, `District` / `State / UT` badge.

---

## 2. Geographic Disambiguation & Safe Highlighting

- **Parent Hierarchy Context (`formatGeographicContext`):**
  - Cities render `<District> District, <State>` (e.g., `Noida` → `Gautam Buddha Nagar District, Uttar Pradesh`; `Greater Noida` → `Gautam Buddha Nagar District, Uttar Pradesh`).
  - Alias hits render an explicit outline pill (e.g., searching `"Gurgaon"` displays `Gurugram` + `Alias: Gurgaon` + `Gurugram District, Haryana`).
  - Localities render `<Sub-locality>, <City>, <State>` (e.g., `Sector 150` → `Noida, Uttar Pradesh`).
  - Projects render `<Locality>, <City>, <State>` (e.g., `Lodha World Towers` → `Worli, Mumbai, Maharashtra`).
  - Internal database IDs are never exposed to users.
- **Safe React Highlighting (`SearchSuggestionHighlight`):** Splits plain strings into JSX text nodes and `<mark className="rounded-[2px] bg-primary-subtle font-bold text-primary">` with zero `dangerouslySetInnerHTML`, case-insensitive matching against normalized queries, and original casing preserved.

---

## 3. State Handling Matrix

| State | Visual & Interactive Behavior |
|---|---|
| **Empty Focus** | Shows compact Recent Searches & Recent Locations (when present) + live directory suggestions from `/api/locations/suggest`. |
| **Loading** | Inline spinner in input + 3-row `SearchLoadingState` skeleton (`role="status"`, `aria-live="polite"`) when no suggestions are displayed yet. Never blocks typing. |
| **No Suggestions** | `SearchEmptyState`: `"No matching locations found for “<query>”"` + `Clear query` button + `Search across All India` button when scoped to a city. |
| **Error** | `SearchErrorState` (`role="alert"`): preserves entered query, explains directory failure honestly, and renders an explicit `Retry` button bypassing cache. |

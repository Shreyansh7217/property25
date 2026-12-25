# 07 — Location Search Integration & Global Synchronization

## Unified City & Locality Autocomplete (`CitySearch`)
Upgraded `CitySearch` (`src/components/discovery/city-discovery-ui.tsx`) to unify Pan-India city, alias, district, and locality lookup against existing `/api/locations/suggest`:
- **Entities Resolved:** Cities (`CITY` → `/cities/[slug]`), Localities (`LOCALITY` → `/cities/[citySlug]/[localitySlug]`), and Search Regions (`SEARCH_REGION` → `/properties?region=[slug]`).
- **Stale Response & Race Safety:** Debounced `170 ms` with `AbortController` and monotonic `requestSeqRef` counter so fast typing never overwrites newer queries with slow earlier responses.
- **Duplicate Disambiguation & Alias Cues:** Displays `District · State` parent subtitles (e.g., `Aurangabad — Chhatrapati Sambhajinagar District · Maharashtra`, `Bihar`, `Bulandshahr District · Uttar Pradesh`), optional `alias: Gurgaon` cue, and accessible `<mark>` highlighting on matched characters.
- **Loading, Empty & Retryable Error States:** Displays an inline loading row while remote lookup runs, honest `"No supported city matches ..."` empty state for unknown strings (`AtlantisXYZ`), and a `role="alert"` retry banner with explicit `Retry` button on HTTP `500` / network errors while gracefully surfacing matched featured cities.
- **Keyboard & Navigation Feedback:** Full `ArrowDown`, `ArrowUp`, `Enter`, `Escape` combobox navigation (`role="combobox"`, `aria-controls`, `aria-expanded`, `role="listbox"`, `role="option"`), persists chosen city to `lsf_recent_cities`, and calls `startNavigationProgress(href)` for immediate Burgundy top-bar feedback.

## Global Header Location Synchronization (`ResponsiveNavigation`)
Updated `src/components/navigation/responsive-navigation.tsx` so navigating to `/cities/[citySlug]` or `/cities/[citySlug]/[localitySlug]` automatically synchronizes the global header `CitySelector` display to the active route city (`Bengaluru`, `Noida`, `Gurugram`, `Shimla`) when no `?city=` query override is set — while keeping explicit user changes via `CitySelector` (`cityChangeHref`) 100% functional and firing `startNavigationProgress()`.

## City-Scoped Search Persistence (`CityQuickSearch`)
Verified live: on `/cities/noida`, selecting `3 BHK` and clicking `Search` routes to `/search?intent=buy&city=Noida&bhk=3`, preserving city, intent, and configuration filters; browser `Back` returns cleanly to `/cities/noida`, and `Forward` restores the filtered search results.

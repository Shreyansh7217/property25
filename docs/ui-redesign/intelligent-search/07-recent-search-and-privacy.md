# Phase 13 — Recent Search & Privacy Architecture

**Primary Module:** `src/lib/search/recent-searches.ts`  
**Consumers:** `src/components/search/location-autocomplete.tsx`, `src/components/search/hero-search.tsx`, `src/components/search/share-and-recent-search.tsx`, `src/components/search/mobile-search-overlay.tsx`

---

## 1. Privacy-Minimized Storage Strategy

Property25 uses strictly browser-local `localStorage` with zero unauthorized server-side history storage and zero cross-device tracking:

| Store | Storage Key | Bound | Stored Fields | Excluded Data |
|---|---|---|---|---|
| **Recent Searches** | `lsf_local_recent_searches` | Max `6` items | Sanitized relative marketplace URL (`/properties?...`, `/search?...`, `/projects?...`), display label (`<= 120` chars), ISO timestamp | External URLs, `token`, `email`, `phone`, `mobile`, `password`, `auth`, `session`, private user IDs |
| **Recent Locations** | `lsf_recent_locations` | Max `5` items | Public geographic metadata (`id`, `kind`, `locality`, `subLocality`, `city`, `district`, `state`, `slug`, `pincode`, `matchedAlias`) | Contact data, auth tokens, account IDs |

---

## 2. User Control & Real-Time Synchronization

- **Individual Removal:** Every Recent Search row (`aria-label="Remove recent search <label>"` in autocomplete; `aria-label="Remove recent search entry"` in `SavedSearchAction` dialog) and every Recent Location chip (`aria-label="Remove <locality> from recent locations"`) can be deleted individually with one click.
- **Bulk Clear:** Dedicated `Clear Recent` / `Clear History` / `Clear` actions wipe their respective stores immediately.
- **Cross-Component Sync:** Mutations dispatch `property25:recent-searches-updated` so Homepage Search, Results Toolbar, Mobile Search Overlay, and the `Recent` dialog update instantaneously in lockstep.
- **Non-Dominance Rule:** Recent Searches and Recent Locations appear ONLY when the search input is empty on focus; the moment the customer begins typing, live directory suggestions take 100% visual priority.

---

## 3. Unavailable Storage Resilience (Journey AE)

Every `localStorage.getItem`, `setItem`, and `removeItem` call is strictly guarded by `try/catch`. Verified in both Vitest (`tests/phase13-intelligent-search.test.tsx`) and live Chromium Playwright (`Journey AE` with `Storage.prototype` throwing `SecurityError`): autocomplete, selection, and search submission continue functioning with `0` uncaught errors.

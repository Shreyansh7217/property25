# Phase 14 — Browsing State Synchronization & Scroll Restoration Architecture

**Production Modules:**
- [`src/lib/search/scroll-restoration.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/search/scroll-restoration.ts)
- [`src/components/search/advanced-search-workspace.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/advanced-search-workspace.tsx)

---

## 1. Single Source of Truth for URL & Browsing State

All browsing parameters live in one synchronized URL + React state pipeline inside `AdvancedSearchWorkspace`:

| Parameter | Source of Truth | Sync Mechanism | Triggers API Refetch? |
|---|---|---|---|
| `purpose`, `category`, `city`, `locality`, `q`, `bhk`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `furnishing`, `sort`, `page`, `pageSize` | `serializeAdvancedSearchUrl` / `parseAdvancedSearchUrl` | `window.history.pushState` + `popstate` listener | Yes (with sequence counter + stale response discard) |
| `view` (`list`, `grid`, `map`) | URL `?view=` param + `localStorage` (`bhumisetu_results_view` for `list`/`grid`) | `handleSelectView` updates `?view=` via `window.history.replaceState` + synced on `popstate` | **No** — zero redundant network requests when toggling view modes |

### 1.1 Browser Back / Forward & Refresh Continuity
- **Page Refresh (`F5`):** Re-hydrates active filters, sort order, page number, and `?view=grid` / `?view=map` directly from the URL without falling back to default state.
- **Browser Back / Forward (`popstate`):** Re-parses both `parseAdvancedSearchUrl` and `?view=` from `window.location.search` so stepping through sort, filter, pagination, and view transitions restores the exact previous screen.
- **Stale Response Guard:** Rapid sort or pagination clicks increment `requestSeqRef.current`; late-arriving responses from superseded requests are ignored rather than overwriting newer results.

---

## 2. Privacy-Safe Scroll Restoration (`scroll-restoration.ts`)

When a customer scrolls down `/properties?sort=price_desc`, opens a listing (`/property/[slug]`), and navigates back, losing their scroll offset breaks comparison flow.

### 2.1 How It Works
1. **Capture on Navigation:** The results list/grid container attaches `onClickCapture` detecting clicks on any `a[href^="/property/"]` anchor and calls `saveResultsScrollPosition(currentUrl, window.scrollY)`.
2. **Storage & Privacy Bounds:** Stored exclusively in browser `sessionStorage` under key `p25_results_scroll_v1` with a strict **15-minute TTL (`900_000 ms`)**, containing only `{ url, scrollY, savedAt }` (no PII, no cookies, no server persistence). Wrapped in `try / catch` so private-browsing `SecurityError` environments degrade gracefully without throwing.
3. **One-Shot Restoration:** On mount (returning to `/properties` with an exact URL match), `consumeResultsScrollPosition(currentUrl)` reads and clears the stored offset and restores `window.scrollTo({ top: savedScrollY, behavior: "auto" })` inside `requestAnimationFrame` once the results DOM has painted.
4. **Clean Invalidation:** Explicitly navigating to a different pagination page (`Page 2`, `Next`, `Previous`) clears any stale scroll entry and smoothly scrolls to the top of the results section.

# Phase 13 — Request Management, Caching & Performance

**Primary Module:** `src/lib/search/location-cache.ts`  
**Consumer:** `src/components/search/location-autocomplete.tsx`

---

## 1. Query Normalization & Context-Keyed Caching

- **Normalization (`normalizeSearchQuery`):** Trims leading/trailing whitespace and collapses repeated spaces (`/\s+/g → " "`), preserving Unicode characters while keeping canonical display spelling untouched.
- **LRU TTL Cache:** Bounded to `60` entries with `3 minute` TTL, keyed strictly by `${cityScope}|${normalizedLowerQuery}|${limit}`.
  - Prevents cross-city suggestion contamination (searching `"Sector"` in `Noida` vs. `Mumbai` uses distinct keys).
  - Eliminates duplicate network requests on backspacing, closing/reopening the popover, or returning from results.
  - Explicit `Retry` after an error passes `bypassCache: true`.

---

## 2. Debouncing, Cancellation & Stale Response Protection

- **Debounce:** `220ms` for live uncached typing (`60ms` on empty focus, `0ms` instant sync on cache hits or explicit `Retry`).
- **Dual Stale-Response Guard:**
  1. Every query/city change cancels the prior pending timer and calls `controller.abort()` on any in-flight `fetch("/api/locations/suggest?...")`.
  2. A monotonic `requestSeqRef` counter verifies `seq === requestSeqRef.current` before committing results or errors—guaranteeing rapid typing (Journey `P`) and mid-request city switches (Journey `Q`) can never let an older delayed response overwrite newer suggestions.

---

## 3. Measured Build & Runtime Performance

- **New npm dependencies added:** `0`.
- **Production Route Sizes (`npm run build`):**
  - `/` (Homepage): `14.4 kB` route (`239 kB` First Load JS)
  - `/properties`: `39.7 kB` route (`273 kB` First Load JS)
  - `/search`: `4.55 kB` route (`236 kB` First Load JS)
- **Live Browser Web Vitals (`1440×900`, local `next start`):**
  - Homepage `/`: `LCP = 1956ms`, `CLS = 0.0007`, `DOM Nodes = 2002`
  - Properties `/properties`: `LCP = 2904ms` (includes remote MongoDB Atlas cold query latency), `CLS = 0`, `DOM Nodes = 1419`
- **Browser Console & Page Errors:** `0` console errors, `0` uncaught exceptions across all 10 viewports.

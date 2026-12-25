# 07 — Location, Interactive Street Map & Nearby Facilities

**Phase:** Super Master Prompt 18/50

---

## 1. Existing Map Infrastructure Preserved & Upgraded

- **Provider & Library:** Reuses Property25's existing `LeafletMapCanvas` (`leaflet` + `supercluster` + provider-neutral OpenStreetMap/tile configuration in `src/lib/maps/provider-config.ts`) — zero new map providers, zero exposed credentials, zero paid API keys.
- **Upgrades in `src/components/maps/property-detail-map.tsx`:**
  - `PropertyMapLoadingState` neutral skeleton while Leaflet client bundle hydrates (`ssr: false`).
  - Refined heights: `350px` desktop (`440px` expanded) and `260px` mobile.
  - **Mobile Touch Scroll Protection:** Adds a non-blocking mobile interaction shield (`Tap to explore map` / `Lock Map` toggle on `< sm`) so vertical page scrolling never gets hijacked by the map canvas, while keeping desktop scroll-wheel locked inline unless expanded.
  - **Bidirectional POI Synchronization:** Plots verified nearby facilities (`kind: "poi"`) with valid WGS84 coordinates alongside the primary property marker and synchronizes marker clicks cleanly with `NearbyFacilitiesSection`.
  - **Privacy Protection Preserved:** Strictly honors `restrictPropertyDetail()` — when `requiresPhoneVerification` is true or coordinates are absent, renders clean locality-level hierarchy without deriving fake exact coordinates or exposing protected addresses.

---

## 2. Synchronized Nearby Facilities Explorer (`src/components/property/detail/property-nearby-facilities.tsx`)

- **Backend Integration:** Lazily queries existing `GET /api/maps/nearby?lat=...&lng=...&radiusKm=3` strictly when `hasCoordinates` is true AND the section enters the viewport via `IntersectionObserver` (`rootMargin: "200px 0px"`), with an explicit `Load Nearby Places` fallback button if `IntersectionObserver` is unavailable (zero unsolicited requests on initial load!).
- **Category Filters:** Compact tabs (`All`, `Transport`, `Schools`, `Hospitals`, `Shopping & Parks`) rendered ONLY for categories containing verified records; selected state in Burgundy Prime (`#6B0F29`), unselected in neutral white/Soft Gray.
- **Compact Facility List (`54px` rows):** Category icon, facility name, sub-category & operational status (when recorded), explicit distance & measurement basis (`0.8 km · Straight-line`, `Road distance`, or `Walking distance` — NEVER inventing travel times or mislabeling straight-line distances!), external OpenStreetMap directions link, and source attribution.
- **Empty & Error States:**
  - `UNCONFIGURED` / `0` records: Honest, concise disclosure explaining that verified landmarks populate when a licensed places provider is connected (zero fabricated schools/hospitals/metro stations).
  - `PROVIDER_ERROR`: Accessible `role="alert"` notice with a functional **`Retry`** button that re-queries `/api/maps/nearby` cleanly.

# Phase 14 — Map Discovery Feasibility, Privacy & Brand Implementation

**Production Modules:**
- [`src/components/maps/leaflet-map-canvas.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/maps/leaflet-map-canvas.tsx)
- [`src/components/search/search-map-view.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/search-map-view.tsx)
- [`src/components/maps/use-property-locations.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/maps/use-property-locations.tsx)

---

## 1. Map Provider & Feasibility Audit

- **Engine:** Open-source **Leaflet** (`leaflet`) + **Supercluster** (`supercluster`) with public Carto Voyager / OpenStreetMap fallback tiles — **zero paid map services, zero API keys required, zero billing accounts introduced**.
- **Lazy Loading:** `LazySearchMapView` is dynamically imported (`next/dynamic(..., { ssr: false })`) inside `AdvancedSearchWorkspace` so Leaflet JS/CSS stays completely out of the initial List/Grid bundle until the user clicks `Map`.
- **Coordinate Availability & Privacy Contract:**
  - All `5` currently seeded listings in the local database have `latitude: null, longitude: null`.
  - Backend privacy protection (`POST /api/account/property-locations`) restricts exact coordinate retrieval to signed-in, phone-verified accounts (`401` for guests, `403` for unverified phone), and even when coordinates are present, `resolvePublicMapLocation({ precision: "APPROXIMATE_PUBLIC" })` deterministically generalizes public pins so street addresses are never exposed.
  - **Zero Fake Pins:** Property25 NEVER fabricates coordinates or plots dummy markers when real coordinates are absent or restricted.

---

## 2. Brand Alignment & Visual Refinement Completed in Phase 14

Before Phase 14, `leaflet-map-canvas.tsx`, `search-map-view.tsx`, and `use-property-locations.tsx` carried legacy off-brand blue (`#2563EB`, `bg-blue-600`, `bg-indigo-700`), `bg-accent`, and maroon `text-primary` property titles.

### 2.1 Map Token Mapping
| Map Element | Before (Legacy) | After (Property25 Phase 14) |
|---|---|---|
| Unselected Price Pill Marker | Blue/slate (`#0F172A` / blue border) | Clean White pill with Deep Slate (`#1E2936`) text & Soft Gray (`#D5D9DD`) border |
| Selected / Hovered Price Pill | Hardcoded blue (`#2563EB`) | **Burgundy Prime (`#6B0F29`)** fill with white text & elevated ring |
| Supercluster Badge | Hardcoded `bg-blue-600` / `bg-indigo-700` | **Deep Slate (`#1E2936`)** default cluster & **Burgundy Prime (`#6B0F29`)** active cluster |
| Drawn Polygon & Radius Overlay | Hardcoded `#2563EB` stroke/fill | **Burgundy Prime (`#6B0F29`)** active boundary with translucent Burgundy fill |
| Map Status Bar & Mobile Fullscreen Header | Generic white / `text-primary` | **Ivory Creme (`bg-warm/65`)** header with Deep Slate headings & Slate Blue (`text-slate-blue-700`) icons |
| Preview Card (`PropertyMapPreview`) | Maroon title + `bg-accent` CTA | Deep Slate title (`text-foreground`), Slate Blue locality pin, Burgundy `View Details` CTA |
| Unavailable / Verified Access Notice | Legacy `bg-accent` button + plain white notice | Ivory Creme (`bg-warm/65`) card, Burgundy `Sign In` / `Return to Property Listings` primary CTAs |

---

## 3. Interactive Capabilities & Failure Handling

- **Geocoded Split View:** Interactive map pane synced two-way with listing cards (`hoveredPropertyId` & `selectedPropertyId`), marker click opening `PropertyMapPreview`, cluster peer switcher, `"Search This Area"` viewport query trigger, draw-polygon area filter, quick straight-line radius presets, and mobile fullscreen map mode (`data-testid="mobile-fullscreen-map"`).
- **Honest Non-Geocoded / Guest Fallback:** Clearly explains map access or coordinate unavailability and offers a prominent **`Return to Property Listings`** button that restores List view immediately.
- **Tile Failure Resilience:** If map tiles fail to load or are offline, Leaflet falls back cleanly across tile mirrors and all listing cards, filters, and the **`List View`** return button remain 100% interactive with zero page crashes.

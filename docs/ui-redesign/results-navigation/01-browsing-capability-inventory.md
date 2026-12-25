# Phase 14 — Browsing Capability & Technical Inventory

**Scope:** Property25 Public Property Results Navigation, Sorting, Pagination, List/Grid/Map Views, Side-by-Side Comparison & Browsing State Preservation  
**Audited Commit Baseline:** Prompt 13 Completed Production State (`src/app/(public)/properties/page.tsx`, `src/components/search/advanced-search-workspace.tsx`)

---

## 1. Existing Search, Sort & Pagination Contract Inventory

Every visible control in Phase 14 binds strictly to real, existing server and frontend contracts without modifying database schemas or backend API endpoints.

### 1.1 Search Endpoints & Routes
- **Primary Route:** `/properties` (`src/app/(public)/properties/page.tsx`)
- **Transaction & SEO Entry Routes:** `/buy`, `/rent`, `/commercial`, `/plots`, `/projects`, `/search` (all feed into or mirror `/properties` query parsing via `parseAdvancedSearchUrl` and `serializeAdvancedSearchUrl`)
- **Live Search API:** `GET /api/search/properties` (`src/app/api/search/properties/route.ts` -> `src/modules/search/service.ts` -> `src/modules/search/query-compiler.ts`)
- **Protected Coordinate API:** `POST /api/account/property-locations` (`src/components/maps/use-property-locations.tsx`) — returns `401` for unauthenticated guests, `403` for unverified phones, and `{ items: Coordinate[] }` for verified accounts. Public browsing stays fully unlocked while exact/map coordinates obey existing backend privacy gates.

### 1.2 Supported Server-Backed Sort Parameters (`src/validations/search-config.ts` & `src/modules/search/query-compiler.ts`)
| Sort Key (`?sort=`) | Visible Marketplace Label | Server SQL / Prisma Ordering | Null Handling |
|---|---|---|---|
| `relevance` | `Relevance` (Default) | Verified / Featured rank + listing recency | Deterministic fallback |
| `newest` | `Newest Listings` | `publishedAt DESC`, `createdAt DESC` | Deterministic fallback |
| `price_asc` | `Price: Low to High` | `price ASC`, `createdAt DESC` | Explicit numeric ordering |
| `price_desc` | `Price: High to Low` | `price DESC`, `createdAt DESC` | Explicit numeric ordering |
| `area_desc` | `Area: Largest First` | Dynamic `areaMetric` (`builtUpAreaSqFt` / `carpetAreaSqFt` / `plotAreaSqFt`) `DESC` | `nulls: "last"` |
| `area_asc` | `Area: Smallest First` | Dynamic `areaMetric` `ASC` | `nulls: "last"` |

- Unsupported/fabricated sort options (e.g., `"Best Deal"`, `"Trending"`, `"Distance"`, `"AI Recommended"`, `"Highest Rated"`) are **strictly excluded**.

### 1.3 Supported Server-Backed Pagination Contract
- **Query Params:** `page` (integer `>= 1`, default `1`; invalid strings like `?page=abc` clamp safely to `1`), `pageSize` (integer `1..40`, default `12`, optional selector `12 | 24` shown only when `totalCount > 12`).
- **Response Fields:** `items`, `totalCount`, `page`, `pageSize`, `totalPages`.
- **Out-of-Range Behavior:** When `totalCount > 0` and requested `page > totalPages` (e.g. `?page=99&pageSize=2`), the client renders an explicit out-of-range recovery notice (`"Page X exceeds the Y available pages"`) with a one-click **`Go to Page 1`** button rather than a misleading empty-inventory error.

### 1.4 Supported Presentation Modes (`?view=`)
| Mode | URL Param | Persistence | Behavior |
|---|---|---|---|
| `list` | omitted (default) or `?view=list` | `localStorage` (`bhumisetu_results_view`) | Primary horizontal marketplace card stack (Prompt 11) |
| `grid` | `?view=grid` | `localStorage` (`bhumisetu_results_view`) | Balanced 2-column (desktop) / 2-column (tablet) / 1-column (mobile) card grid |
| `map` | `?view=map` | URL-synchronized only (does not overwrite default List/Grid preference) | Lazy-loaded (`next/dynamic`, `ssr: false`) Leaflet + Supercluster split view or honest unavailability / verified-access notice |

### 1.5 Live Local Database Inventory (Observed During Audit)
- **Active Published Properties:** `5` Residential Sale listings (`Lodha World Towers ₹14.85 Cr`, `Sobha Dream Acres ₹1.42 Cr`, `DLF The Camellias ₹62 Cr`, `Prestige Lakeside Habitat ₹2.48 Cr`, `Godrej Woods ₹3.45 Cr`).
- **Geocoded Coordinates in Local DB:** `0` of `5` listings carry stored `latitude`/`longitude`.
- **Pagination Testing Method:** Real supported `?pageSize=2` query splits the `5` live listings across **3 genuine server-backed pages** (`2 + 2 + 1`) without fabricating a single record.

---

## 2. Baseline Visual & UX Weaknesses Identified Before Phase 14

Captured in `docs/ui-redesign/results-navigation/screenshots/baseline/`:
1. **Unbranded Map Colors (`leaflet-map-canvas.tsx` & `search-map-view.tsx`):** Hardcoded off-brand blue `#2563EB`, `bg-blue-600`, `bg-indigo-700`, and legacy `bg-accent` / maroon `text-primary` property titles conflicted with Property25's locked Burgundy Prime (`#6B0F29`), Slate Blue (`#2F4A64`), Ivory Creme (`#F8F4EA`), and Deep Slate (`#1E2936`) palette.
2. **Maroon Comparison Table Cells (`original-compare-modal.png`):** Every body value cell in `PropertyCompareModal` used `text-primary` (Burgundy) instead of crisp Deep Slate (`text-foreground`), reducing scannability across 2–4 compared properties.
3. **Inline Mobile Sort Select (`original-mobile-results.png`):** Mobile sorting relied on a tight inline dropdown instead of a touch-friendly bottom sheet with 48px radio rows and explicit active check indicators.
4. **Compact 32px Pagination Controls:** Previous pagination buttons were `32px` tall (below 40–44px ergonomic target), lacked a clear `"Showing X–Y of Z"` summary integrated with navigation, and lacked explicit out-of-range page recovery (`?page=99`).
5. **View State & Scroll Loss:** Switching List/Grid/Map did not synchronize `?view=` into the URL for shareability/refresh preservation, and clicking into a property detail page and pressing Browser Back did not restore the visitor's scroll offset on `/properties`.

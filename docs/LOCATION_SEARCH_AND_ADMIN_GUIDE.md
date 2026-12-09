# Pan-India Location Search & Super Admin Maintenance Guide

## 1. Public Location APIs

| Endpoint | Query Parameters | Purpose |
|---|---|---|
| `GET /api/locations/states` | `type=STATE\|UNION_TERRITORY`, `q` | Returns all 36 official States & Union Territories with live district & city/town counts |
| `GET /api/locations/districts` | `stateId` / `stateCode` / `stateSlug`, `q`, `limit` | Returns dependent districts for a State/UT with city/town counts |
| `GET /api/locations/cities` | `q`, `stateId`, `stateCode`, `districtId`, `settlementType`, `popularOnly`, `includeRegions`, `page`, `limit` | Indexed paginated search across all 5,055 Indian cities/towns, PIN codes, and aliases |
| `GET /api/locations/suggest` | `q`, `city`, `stateId`, `limit` | Nationwide autocomplete returning Regions, Cities/Towns (with District & State context), Localities, Sub-localities, Districts, and States/UTs |
| `GET /api/locations/localities` | `city` / `cityId` / `region`, `q`, `limit` | Returns localities & sub-localities scoped to the selected city or region |

## 2. Public UX Flows

- **Header City Selector (`src/components/navigation/city-selector.tsx`)**: Displays popular markets by default, includes a grouped **State / Union Territory** filter (`28 States` & `8 Union Territories`), and performs debounced server-side search across all 5,055 cities/towns with `District, State/UT` disambiguation and `Alias` badges. Works identically on desktop dropdown and mobile bottom sheet.
- **Hero Search & `/search` (`src/components/search/hero-search.tsx`, `src/app/(public)/search/page.tsx`)**: Supports `state`, `district`, `city`, and `locality` URL parameters and renders truthful zero-inventory empty states for valid Pan-India towns that do not yet have active properties.
- **Explore Cities (`/cities` & `/cities/[citySlug]`)**: Displays national coverage metrics (`36 States & UTs · 790 Districts · 5,055 Cities & Towns`), features live server-backed Pan-India city search without bloating DOM size, and applies `noindex` automatically on zero-inventory towns lacking explicit SEO metadata.

## 3. Super Admin Workflows

- **Property Creator & Editor (`/admin/properties/new`, `/admin/properties/[id]/edit`)**:
  - Step 3 provides dependent cascading selectors: **State / Union Territory (36)** → **District (optional)** → **City / Town (server-searchable across 5,055 settlements)** → **Locality / Area**.
  - For newly imported towns without pre-seeded localities, admins can select **`+ Enter locality / area / neighbourhood manually`** to enter a real locality name (`customLocalityName`), which cleanly finds-or-creates a normalized `Locality` under the selected city without breaking existing metro properties.
- **Location Management Console (`/admin/locations`)**:
  - Tabs for **States / UTs**, **Districts**, **Cities & Towns**, **Localities**, **Sub-localities**, **Search Regions**, **Countries**, and **Search Aliases**.
  - Top **Pan-India Official LGD Coverage** banner backed by `GET /api/admin/locations/imports` with expandable Import History audit table.
  - Parent filtering by State/UT Type (`STATE` vs `UNION_TERRITORY`), State/UT selector, District drill-down (`Districts →`, `Towns →`), LGD code & Settlement Type badges, and reference-safe deletion guards (prevents deleting States with districts/cities, Districts with cities, or Cities with localities/listings).

## 4. CLI Maintenance Commands

```bash
# Preview changes without modifying MongoDB Atlas
npm run locations:import:dry-run

# Run idempotent non-destructive upsert + index verification
npm run locations:import

# Verify live MongoDB integrity (28 States, 8 UTs, 790 Districts, 5,055 Cities, 0 broken property refs)
npm run locations:validate
```

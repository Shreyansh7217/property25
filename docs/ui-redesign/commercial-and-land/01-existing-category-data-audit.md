# 01 — Existing Category Data Audit

## Live Database & Taxonomy Audit Summary
Inspected live MongoDB collections (`propertycategories`, `propertytypes`, `properties`) and `src/modules/taxonomy/seed-data.ts` prior to UI implementation.

### Supported Property Categories (6 Live Taxonomy Records)
| Category Code | Route Slug | Allowed Purposes | Live Active Properties | Draft Properties | Subtype Count |
|---|---|---|---:|---:|---:|
| `RESIDENTIAL` | `residential` | `BUY`, `RENT` | 5 | 0 | 12 |
| `COMMERCIAL` | `commercial` | `BUY`, `RENT`, `LEASE` | 0 | 2 | 9 |
| `COWORKING` | `coworking` | `LEASE`, `RENT` | 0 | 0 | 6 |
| `INDUSTRIAL` | `industrial` | `BUY`, `RENT`, `LEASE` | 0 | 0 | 7 |
| `LAND_PLOTS` | `land-plots` | `BUY`, `LEASE` | 0 | 0 | 7 |
| `PG_COLIVING` | `pg-coliving` | `RENT` | 0 | 0 | 6 |

### Audited Subtypes per Commercial & Land Category
- **Commercial (`COMMERCIAL` — 9 subtypes):** `office-space`, `commercial-plot`, `commercial-shop`, `commercial-land`, `showroom`, `commercial-building`, `retail-space`, `business-centre`, `other-commercial`.
- **Coworking (`COWORKING` — 6 subtypes):** `dedicated-desk`, `hot-desk`, `private-cabin`, `managed-office`, `meeting-room`, `shared-office`.
- **Industrial (`INDUSTRIAL` — 7 subtypes):** `warehouse`, `factory`, `industrial-shed`, `manufacturing-facility`, `logistics-facility`, `industrial-building`, `industrial-plot`.
- **Land & Plots (`LAND_PLOTS` — 7 subtypes):** `residential-plot`, `commercial-plot`, `commercial-land`, `agricultural-land`, `farm-land`, `industrial-plot`, `other-land`.

### Dynamic Attribute Schema Audit (`src/modules/taxonomy/seed-data.ts`)
Confirmed real backend dynamic attribute keys already provisioned in taxonomy metadata:
- **Commercial / Office / Coworking:** `workstations`, `cabins`, `meeting_rooms`, `lease_terms`, `lock_in_period_months`, `pantry`, `washrooms`, `power_backup`, `central_ac`, `parking_spaces`.
- **Industrial / Warehouse:** `ceiling_height`, `floor_loading_capacity`, `power_availability`, `loading_unloading_area`, `road_access`, `industrial_approvals`.
- **Land / Plots:** `plot_dimensions`, `road_width`, `boundary_status`, `land_use`, `approval_details`, `ownership_type`, `corner_plot`, `facing`.

### Integrity Findings & Honesty Rules
1. Live database holds **0 active** commercial, coworking, industrial, or land listings (`2` commercial drafts exist and are rightly excluded from public discovery).
2. Public category hubs **must never substitute residential listings** when commercial or land inventory is empty.
3. Detected a stale denormalized `category.propertyTypeCount` value in DB (`7` for Commercial vs `9` actual types; `6` for Industrial vs `7` actual types). Fixed UI rendering in `src/app/(public)/categories/[categorySlug]/page.tsx` to read exact live `category.propertyTypes.length` with safe fallback.

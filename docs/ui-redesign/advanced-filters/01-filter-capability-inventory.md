# Phase 12 — Filter Capability Inventory

**Product:** Property25 (`https://property25-new-476a7f.vercel.app/`)  
**Routes:** `/properties`, `/search`  
**Backend Sources:** `src/modules/search/filter-resolver.ts`, `src/modules/search/query-compiler.ts`, `src/lib/search/prune-filters.ts`, `src/validations/search-config.ts`, `src/app/api/search/filters/route.ts`, `src/app/api/search/properties/route.ts`

---

## 1. Taxonomy & Purpose Scope

The backend resolves filter definitions dynamically by `(purposeCode, categorySlug, propertyTypeSlug)` via `/api/search/filters` and `/api/search/properties`:

- **Listing Purposes (`purpose`):** `buy` (Outright Purchase), `rent` (Monthly Rental / PG), `lease` (Structured Commercial / Coworking / Industrial / Land Lease).
- **Property Categories (`category`):** `residential`, `commercial`, `pg-coliving`, `coworking`, `land-plots`, `industrial`.
- **Property Subtypes (`type` / `types`):** Category-scoped multi-select slugs (e.g., for Residential: `apartment`, `residential-plot`, `independent-house`, `villa`, `builder-floor`, `penthouse`, `duplex`, `studio-apartment`, `farmhouse`, `serviced-apartment`, `independent-floor`, `other-residential`). Compiled in Prisma via `propertyTypeDefinition: { slug: { in: requestedTypeSlugs } }`.

---

## 2. Complete Verified Filter Matrix (24 Core Keys + Multi-Select Subtypes + Dynamic `dyn_*`)

| Level | Filter Key | UI Display Label | Query Parameter(s) | Control Type | Contextual Availability |
|---|---|---|---|---|---|
| **Level 1 (Essential)** | `types` / `type` | Property Type | `types`, `type` | Multi-select rounded-square checkboxes (`Show More Types (+N)` after 5) | All categories with >0 active subtypes |
| **Level 1 (Essential)** | `budget` | Purchase Budget (INR) / Monthly Rent Budget | `minPrice`, `maxPrice` | Non-linear dual slider + exact INR inputs + quick presets | All categories (Buy vs Rent/Lease/PG scale) |
| **Level 1 (Essential)** | `bhk` | BHK Configuration | `bhk` (`0`..`5`) | Multi-select tile grid (`2-col` desktop, `3-col` mobile) | Residential living only (`!isPlot && !isPg && !isCommercial`) |
| **Level 1 (Essential)** | `pg_gender` | Resident Eligibility | `pgGender` | Single-select button group | `pg-coliving` only |
| **Level 1 (Essential)** | `pg_sharing` | Occupancy / Sharing | `pgSharing` | Multi-select button group | `pg-coliving` only |
| **Level 1 (Essential)** | `road_width_ft` | Facing Road Width (Min Ft) | `roadWidthMinFt` | Single-select threshold | Plots / Land only |
| **Level 2 (Refinement)** | `area` | Area Size / Plot Area & Dimensions | `areaMetric`, `areaUnit`, `minArea`, `maxArea` | Basis selector + Unit selector + Sq. Ft. slider + Min/Max + Sq. Ft. conversion readout | All categories (`plot` locked for Land/Plots) |
| **Level 2 (Refinement)** | `furnishing` | Furnishing Status | `furnishing` | Multi-select button group (`furnished`, `semi_furnished`, `unfurnished`) | Hidden for Plots & Industrial |
| **Level 2 (Refinement)** | `possession` | Possession Status | `possession` | Multi-select button group | `BUY` only (`!isPg && !isCoworking`) |
| **Level 2 (Refinement)** | `posted_by` | Posted By | `postedBy` (`OWNER`, `BROKER`, `BUILDER`) | Multi-select checkboxes | All categories |
| **Level 2 (Refinement)** | `workstations_min` | Minimum Workstations | `workstationsMin` | Single-select threshold | Commercial / Coworking |
| **Level 3 (More Filters)** | `available_from` | Available By Date | `availableFrom` | Date / timeline selector | `RENT`, `LEASE`, `pg-coliving` |
| **Level 3 (More Filters)** | `deposit_max` | Maximum Security Deposit (INR) | `depositMax` | Debounced numeric INR input | `RENT`, `LEASE`, `pg-coliving` |
| **Level 3 (More Filters)** | `age` | Property Age | `age` | Multi-select chips | Hidden for Plots |
| **Level 3 (More Filters)** | `floor` | Floor Preference | `floor` | Multi-select chips | Multi-floor buildings only |
| **Level 3 (More Filters)** | `facing` | Facing Direction | `facing` | Multi-select chips (8 cardinal/intercardinal directions) | All categories |
| **Level 3 (More Filters)** | `ownership_type` | Ownership Type | `ownershipType` | Multi-select checkboxes | `BUY` only |
| **Level 3 (More Filters)** | `bathrooms` | Minimum Bathrooms / Washrooms | `bathrooms` | Single-select threshold (`1+`..`4+`) | Residential / Commercial |
| **Level 3 (More Filters)** | `parking_spaces` | Covered / Reserved Parking | `parkingSpaces` | Single-select threshold | Residential / Commercial |
| **Level 3 (More Filters)** | `cabins_min` | Minimum Private Cabins | `cabinsMin` | Single-select threshold | Commercial / Coworking |
| **Level 3 (More Filters)** | `pg_food`, `pg_ac`, `pg_wifi` | Meals / AC / Wi-Fi | `pgFood`, `pgAc`, `pgWifi` | Boolean toggle switches | `pg-coliving` only |
| **Level 3 (More Filters)** | `amenities` | Amenities & Facilities | `amenities` | Searchable checkbox list | Rendered only when DB returns >0 amenities |
| **Level 3 (More Filters)** | `listing_attributes` | Listing Quality & Media | `verifiedOnly`, `featuredOnly`, `hasPhotos`, `hasVideos`, `recentlyPostedDays` | Checkboxes + freshness selector | All categories |
| **Level 3 (More Filters)** | `dyn_*` | Dynamic Taxonomy Attributes | `dyn_<fieldKey>` | Dynamic JSONB field controls | Category/subtype dynamic templates |

---

## 3. Unsupported / Intentionally Omitted Features (Zero Fabrication Policy)

- **Per-option facet match counts** (e.g., `Apartment (142)`): Backend API does not compute per-option aggregations. Zero placeholder counts are displayed.
- **Price distribution histograms:** No price-bucket histogram endpoint exists. Omitted cleanly.
- **Live mobile draft match count** (`View 42 Homes`): Mobile bottom drawer stages changes locally without spamming requests on every tap; CTA displays honest `Apply Filters` or `Apply Filters (N)`.
- **Amenities on empty local table:** Local PostgreSQL `Amenity` table currently has `0` seeded rows; `filter-resolver.ts` legitimately omits `amenities` when empty, and the UI follows the backend schema verbatim.

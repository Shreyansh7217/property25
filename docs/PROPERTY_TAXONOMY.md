# Property Taxonomy Architecture

## Overview

BhumiSetu implements a database-driven, normalized **Property Taxonomy** designed to eliminate uncontrolled string typing and separate transaction intentions, top-level categories, property subtypes, dynamic attributes, and developer new-project discovery.

Because PostgreSQL enum types (`PropertyCategory`, `PropertyType`) already existed on the legacy `Property` table and share the `pg_type` namespace with tables, relational taxonomy entities use explicit `*Definition` names while preserving legacy enum bridge fields (`legacyCategory`, `legacyPropertyType`) and nullable foreign keys on `Property`.

---

## 1. Taxonomy Hierarchy & Core Entities

| Entity | Purpose | Key Constraints / Fields |
|---|---|---|
| `ListingPurpose` | Transaction intentions (`BUY`, `RENT`, `LEASE`) | Unique `code` & `slug`, `displayOrder`, `enabled`, `isDefault` |
| `PropertyCategoryDefinition` | Primary marketplace categories | Unique `code` & `slug`, `icon`, optional `imageAssetId`, `supportsNewProjects`, `status` (`TaxonomyStatus`), `isVisible` |
| `PropertyCategoryPurpose` | Category-to-purpose eligibility matrix | Composite `(categoryId, purposeId)` unique key |
| `PropertyTypeDefinition` | Canonical property subtypes (e.g., `APARTMENT`, `BOYS_PG`, `WAREHOUSE`) | Unique `code` & `slug`, primary `categoryId`, `legacyType`, `icon`, `status`, `isVisible` |
| `PropertyTypeCategoryContext` | Secondary cross-category placements without duplicate subtype IDs | Composite `(propertyTypeId, categoryId)` unique key |
| `PropertyTypePurpose` | Subtype-to-purpose overrides (`BUY`, `RENT`, `LEASE`) | Composite `(propertyTypeId, purposeId)` unique key |

---

## 2. Listing Purposes & Category Availability

Three canonical `ListingPurpose` codes exist (`displayOrder` 1–3):

1. `BUY` (`/properties?purpose=buy`) — Outright purchase or sale
2. `RENT` (`/properties?purpose=rent`) — Residential, PG, or workspace rental
3. `LEASE` (`/properties?purpose=lease`) — Commercial and industrial leaseholds

Purposes are scoped per category (`PropertyCategoryPurpose`) and optionally refined per subtype (`PropertyTypePurpose`):

- **Residential** (`residential`): `BUY`, `RENT` (with subtypes like `RESIDENTIAL_PLOT` or `SERVICED_APARTMENT` restricted appropriately where seeded)
- **Commercial** (`commercial`): `BUY`, `LEASE`, `RENT`
- **PG / Co-living** (`pg-coliving`): `RENT`
- **Coworking** (`coworking`): `RENT`, `LEASE`
- **Land / Plots** (`land-plots`): `BUY`, `LEASE`
- **Industrial** (`industrial`): `BUY`, `LEASE`, `RENT`

---

## 3. Canonical Categories & Property Subtypes

Live PostgreSQL seed state contains **6 Categories** and **43 Canonical Property Types**:

1. **Residential** (`RESIDENTIAL`, `supportsNewProjects: true`): Apartment / Flat (`APARTMENT`), Independent House (`INDEPENDENT_HOUSE`), Villa (`VILLA`), Builder Floor (`BUILDER_FLOOR`), Studio Apartment (`STUDIO_APARTMENT`), Penthouse (`PENTHOUSE`), Duplex (`DUPLEX`), Residential Plot (`RESIDENTIAL_PLOT`), Farmhouse (`FARMHOUSE`), Serviced Apartment (`SERVICED_APARTMENT`), Independent Floor (`INDEPENDENT_FLOOR`), Other Residential (`OTHER_RESIDENTIAL`).
2. **Commercial** (`COMMERCIAL`, `supportsNewProjects: true`): Office Space (`COMMERCIAL_OFFICE`), Commercial Shop (`COMMERCIAL_SHOP`), Showroom (`SHOWROOM`), Commercial Building (`COMMERCIAL_BUILDING`), Retail Space (`RETAIL_SPACE`), Business Centre (`BUSINESS_CENTRE`), Commercial Land (`COMMERCIAL_LAND`), Commercial Plot (`COMMERCIAL_PLOT`), Other Commercial (`OTHER_COMMERCIAL`).
3. **PG / Co-living** (`PG_COLIVING`): Boys PG (`BOYS_PG`), Girls PG (`GIRLS_PG`), Unisex PG (`UNISEX_PG`), Hostel (`HOSTEL`), Shared Accommodation (`SHARED_ACCOMMODATION`), Co-living Space (`COLIVING_SPACE`).
4. **Coworking** (`COWORKING`): Dedicated Desk (`DEDICATED_DESK`), Hot Desk (`HOT_DESK`), Private Cabin (`PRIVATE_CABIN`), Managed Office (`MANAGED_OFFICE`), Meeting Room (`MEETING_ROOM`), Shared Office (`SHARED_OFFICE`).
5. **Land / Plots** (`LAND_PLOTS`, `supportsNewProjects: true`): Agricultural Land (`AGRICULTURAL_LAND`), Farm Land (`FARM_LAND`), Industrial Plot (`INDUSTRIAL_PLOT`), Other Land (`OTHER_LAND`), plus cross-category `PropertyTypeCategoryContext` links for canonical `RESIDENTIAL_PLOT`, `COMMERCIAL_PLOT`, and `COMMERCIAL_LAND`.
6. **Industrial** (`INDUSTRIAL`, `supportsNewProjects: true`): Warehouse (`WAREHOUSE`), Factory (`FACTORY`), Industrial Shed (`INDUSTRIAL_SHED`), Manufacturing Facility (`MANUFACTURING_FACILITY`), Logistics Facility (`LOGISTICS_FACILITY`), Industrial Building (`INDUSTRIAL_BUILDING`), plus cross-category context link to canonical `INDUSTRIAL_PLOT`.

### New Projects Integration Boundary

- Categories with `supportsNewProjects = true` (`Residential`, `Commercial`, `Land / Plots`, `Industrial`) surface dedicated integration links to `/search?intent=projects` and the existing `Project` model (`Project` inventory belongs to later builder modules, separate from individual property listings).

---

## 4. Safe Lifecycle, Governance & Extensibility

- **Code-change-free subtypes**: Admins with `admin:manage_taxonomy` can add subtypes in `/admin/properties/categories`, map allowed `ListingPurpose` rules, link existing `PropertyFieldDefinition` schemas, and control homepage CMS exposure without code deploys.
- **Safe deletion**: `PropertyTypeDefinition` and `PropertyCategoryDefinition` rows cannot be hard-deleted if referenced by existing properties or category subtypes (`conflict` -> `409`). Archiving (`status = ARCHIVED`, `isVisible = false`) hides them from new public selectors while preserving historical records.
- **No silent breakage of showcases**: Unpublishing/disabling a category automatically filters it out of public discovery (`getActiveCategories`, `resolveHomepageShowcases`).


## Prompt 06 Integration

- Search filtering consumes active published taxonomy rules (`PropertyCategoryDefinition`, `PropertyTypeDefinition`, `PropertyTypeField`, `ListingPurpose`) via `src/modules/search/filter-resolver.ts` and `src/lib/search/prune-filters.ts`.
- Switching categories or subtypes automatically strips non-applicable filter values (e.g., removing `bhk` & `furnishing` when transitioning from Residential Apartment to Residential Plot) while retaining compatible city/region, budget, and amenity criteria.


## Prompt 09 Integration (Property Posting Wizard)

- `PropertyPostingWizard` (`src/components/posting/property-posting-wizard.tsx`) reads live `ListingPurpose` rules, active categories, and cross-category `PropertyTypeDefinition` entries via `getActiveCategories({ includeTypes: true })`, dynamically filtering categories by Step 1 Purpose and subtypes by Step 2 Category + Purpose.
- Switching subtypes in Step 2 triggers `GET /api/taxonomy/fields`, prunes incompatible attributes cleanly, and notifies the seller of removed values.

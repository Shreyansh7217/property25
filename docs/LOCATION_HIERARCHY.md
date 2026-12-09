# India Location Hierarchy & Alias Resolution

## Overview

BhumiSetu models Indian geography in a structured relational hierarchy inside PostgreSQL (`prisma/schema.prisma`), supplemented by composite metropolitan search regions and normalized spelling/colloquial alias resolution. Existing `Property` and `Project` `Location` records bridge cleanly via nullable foreign keys (`cityRefId`, `localityRefId`, `subLocalityRefId`) without breaking legacy search queries.

---

## 1. Hierarchy Levels & Core Models

```
Country (India, +91, INR)
 └── State (StateType: STATE | UNION_TERRITORY)
      └── City (canonical slug, Tier-1 flag, metro flag, optional coords)
           ├── Locality (pincode optional/validated, popularityWeight, landmark)
           │    └── SubLocality (SECTOR | NEIGHBORHOOD | PHASE | CORRIDOR | EXTENSION | BLOCK)
           └── SearchRegionCity ──> SearchRegion (e.g., Delhi NCR)

LocationAlias ──> COUNTRY | STATE | CITY | LOCALITY | SUB_LOCALITY | SEARCH_REGION
```

Live seeded baseline verified in PostgreSQL (`bhumisetu_dev`):

- **1 Country**: India (`IN`)
- **8 States / UTs**: Maharashtra, Karnataka, Delhi, Haryana, Uttar Pradesh, Telangana, Tamil Nadu, West Bengal
- **12 Canonical Cities**: Mumbai, Navi Mumbai, Thane, Pune, Bengaluru, Delhi, Gurugram, Noida, Greater Noida, Hyderabad, Chennai, Kolkata
- **1 Composite Search Region**: Delhi NCR (`delhi-ncr` -> Delhi, Gurugram, Noida, Greater Noida)
- **27 Localities** and **9 SubLocalities** (e.g., Bandra West, Indiranagar, Golf Course Road, Cyber City, Sector 150, HITEC City, Gachibowli, OMR)
- **16 Location Aliases** (e.g., `Bombay` -> Mumbai, `Bangalore` / `BLR` -> Bengaluru, `Gurgaon` -> Gurugram, `NCR` / `Delhi-NCR` -> Delhi NCR)

---

## 2. Data Integrity & Validation Rules (`src/validations/locations.ts`)

- **Strict Parent Validation**: Every child node requires a valid parent reference (`State.countryId`, `City.stateId`, `Locality.cityId`, `SubLocality.localityId`). Cross-parent mismatches are rejected server-side.
- **Canonical Uniqueness**: Duplicate canonical slugs and conflicting names within the same parent scope (e.g., duplicate city within the same state) are rejected with `409 Conflict`.
- **Indian Pincodes**: Optional; when supplied, validated against `^[1-9][0-9]{5}$` (`indianPincodeSchema`).
- **Paired Coordinates**: Optional; `latitude` (`[-90, 90]`) and `longitude` (`[-180, 180]`) must either both be set or both omitted (`coordinatePairRefinement`). Null coordinates/pincodes are preferred over guessed values.
- **No Unaudited Hard Deletes**: Cities with localities/regions/listings and localities with sub-localities/listings cannot be deleted; admins deactivate (`isActive = false`) them while preserving referential integrity.

---

## 3. Alias Normalization & Resolution

`normalizeLocationAliasText(raw)` lowercases, trims, collapses whitespace, replaces punctuation separators (`-`, `_`, `/`, `.`) with single spaces, and generates canonical lookup keys (`normalizedAlias`) stored in `LocationAlias`.

Resolution order (`resolveLocation(query)` in `src/modules/locations/service.ts`):

1. Normalized `LocationAlias` match (priority-ordered, active targets only)
2. Direct `SearchRegion` slug/name match
3. Direct `City` slug/name match
4. Direct `Locality` / `SubLocality` slug/name match

Autocomplete (`searchLocationSuggestions` -> `/api/locations/suggest`) surfaces grouped suggestions (`Regions & Cities` vs `Localities`) with matched alias labels (e.g., `Matched alias: Gurgaon`) while emitting canonical slugs for clean URLs.

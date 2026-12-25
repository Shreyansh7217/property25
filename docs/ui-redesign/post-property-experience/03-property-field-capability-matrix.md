# 03 — Property Field Capability Matrix (Phase 24)

## Supported Listing Purposes
- `BUY` — Sell Property (Outright Residential, Commercial, Industrial, or Plot/Land sale)
- `RENT` — Rent / PG Accommodation (Monthly residential rental, retail rental, or PG / Co-living)
- `LEASE` — Commercial / Land Lease (Office, Retail, Coworking, Warehouse, Industrial, or Land lease)

## Category-Specific Core Field Adaptation (`DynamicPropertyFieldsStep` + `buildPayload`)
| Field | Residential (`APARTMENT`, `VILLA`, `INDEPENDENT_HOUSE`, `BUILDER_FLOOR`, `PENTHOUSE`, `STUDIO`, `FARMHOUSE`) | Commercial (`COMMERCIAL_OFFICE`, `RETAIL_SHOP`, `WAREHOUSE`, `CO_WORKING`) | Plots & Land (`RESIDENTIAL_PLOT`) | PG / Co-living (`PG_ACCOMMODATION`) |
|---|---|---|---|---|
| **Bedrooms / BHK** | Shown (`0 = 1 RK / Studio`) | Hidden & pruned (`null`) | Hidden & pruned (`null`) | Hidden & pruned (`null`) |
| **Bathrooms / Washrooms** | Shown (`Bathrooms`) | Shown (`Washrooms`) | Hidden & pruned (`null`) | Hidden |
| **Balconies** | Shown | Hidden & pruned (`null`) | Hidden & pruned (`null`) | Hidden & pruned (`null`) |
| **Plot / Land Area (sq.ft.)** | Optional (villas/houses) | Optional | **Shown + live `sq.yd.` & `acres` conversion** | Hidden |
| **Carpet / Built-up / SBA (sq.ft.)** | Shown | Shown | Hidden & pruned (`null`) | Hidden |
| **Floor Number & Total Floors** | Shown | Shown | Hidden & pruned (`null`) | Hidden |
| **Covered & Open Parking Bays** | Shown | Shown | Hidden & pruned (`0`) | Hidden |
| **Furnishing / Fit-out Condition** | Shown (`Furnishing Status`) | Shown (`Fit-out Condition`) | Hidden & pruned (`null`) | Shown (`Furnishing Status`) |
| **Facing Direction** | Shown | Shown | Shown | Shown |
| **Property Age (Years)** | Shown | Shown | Hidden & pruned (`null`) | Shown |
| **Taxonomy Dynamic Fields (`/api/taxonomy/fields`)** | Resolved per subtype + purpose | Resolved per subtype + purpose | Resolved per subtype + purpose | Resolved per subtype + purpose |

## Required vs Optional Field Enforcement (`validateStepBeforeNext` + `propertyPostingMutationSchema`)
- **Step 1 (Purpose):** Required (`BUY`, `RENT`, or `LEASE` within `limits.allowedPurposes`).
- **Step 2 (Category & Subtype):** Required (`categoryDefinitionId` + `propertyTypeDefinitionId`).
- **Step 3 (Location):** Required (`cityId`, `localityId` OR `customLocalityName` >= 2 chars, `privateAddress` >= 5 chars). Optional: `stateId`, `districtId`, `subLocalityId`, `societyName`, `pincode`, `latitude`, `longitude`.
- **Step 4 (Specifications):** Required taxonomy fields per subtype (validated via `validateDynamicFieldValues`); core dimensions optional unless enforced by subtype taxonomy.
- **Step 5 (Pricing):** Required (`price > 0`, `priceFrequency`, `possessionStatus`). Optional: `securityDeposit`, `maintenanceMonthly`, `isPriceNegotiable`, `availableFrom`, `reraRegistrationNo`.
- **Step 6 (Amenities):** Optional (`amenityIds`, up to 8 `highlightsText`).
- **Step 7 (Media):** Cover photo required when `limits.requireCoverImage === true`; supports `IMAGE` (`maxImages`), `FLOOR_PLAN` (`maxFloorPlans`), `VIDEO` (`maxVideos`), `BROCHURE` (`maxBrochures`).
- **Step 8 (Details & Advertiser):** Required (`title` 10–160 chars, `description` 30–6000 chars). Optional: `advertiserDisplayName`, `contactPreference`, verified `organizationId`, `assignedToUserId`.

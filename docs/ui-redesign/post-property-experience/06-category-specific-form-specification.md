# 06 — Category-Specific Form Specification (Phase 24)

## Dynamic Field Engine & Category Adaptation
Implemented across `src/components/posting/dynamic-property-fields-step.tsx` and `src/components/posting/property-posting-wizard.tsx` (`resolveListingKind` + `/api/taxonomy/fields`).

### Residential Properties
- Shows Bedrooms / BHK (`0 = 1 RK / Studio`), Bathrooms, Balconies, Carpet / Built-up / Super Built-up Area (`sq.ft.`), Floor Number, Total Floors, Covered & Open Parking Bays, Furnishing Status, Facing Direction, and Property Age.
- Displays subtype-specific taxonomy groups dynamically from `/api/taxonomy/fields`.
- Live preview card renders `X BHK`, `Y Bath`, carpet/SBA area, furnishing status, and facing direction.

### Commercial Properties (Offices, Retail, Warehouses, Coworking)
- Automatically hides residential `Bedrooms / BHK` and `Balconies` inputs and prunes `bedrooms: null` and `balconies: null` inside `buildPayload`.
- Adapts labels cleanly: `Bathrooms` → `Washrooms`, `Furnishing Status` → `Fit-out Condition`.
- Live preview card displays `Washrooms`, floor plate area (`sq.ft.`), fit-out condition, and `/ mo` suffix on commercial leases.

### Plots & Land
- Automatically hides `Bedrooms`, `Bathrooms`, `Balconies`, `Carpet/Built-up/SBA Area`, `Floor Number`, `Total Floors`, `Parking`, `Furnishing`, and `Property Age` — and prunes all incompatible residential fields to `null` / `0` in `buildPayload` even if the seller previously filled them under Residential.
- Displays **Plot / Land Area (sq.ft.)** with live instant unit helper:
  - Square Yards conversion (`sqft / 9`) shown immediately below the input.
  - Acres conversion (`sqft / 43,560`) shown automatically when area >= 4,356 sq.ft. (`0.10 acres`).
- Live preview card displays `Plot Area (sq.ft.)` + Acres equivalent and Facing Direction — never showing BHK or Furnishing.

### Stale Dynamic Attribute Pruning
- Switching `propertyTypeId` or `purpose` triggers a fresh `/api/taxonomy/fields` fetch; any previously entered `dynamicAttributes` keys not present in the new subtype schema are automatically pruned and announced via a non-intrusive `role="status"` notice (`Adjusted subtype specifications: cleared N incompatible attribute(s)`).

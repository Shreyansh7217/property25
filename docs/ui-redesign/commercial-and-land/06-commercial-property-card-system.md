# 06 — Commercial Property Card System

## Core Implementation Files
- [`src/lib/property/card-specs.ts`](../../../src/lib/property/card-specs.ts) (`extractPropertyCardSpecs`)
- [`src/components/property/property-card.tsx`](../../../src/components/property/property-card.tsx) (`PropertyCard`)
- [`src/components/property/price-display.tsx`](../../../src/components/property/price-display.tsx) (`PriceDisplay`)

## Category-Adaptive Card Specification Priority
`extractPropertyCardSpecs()` routes each `PropertySummary` through `resolveSummaryAssetProfile()` so cards surface decision-grade commercial facts rather than residential BHK fields:

### 1. Office Space & Coworking (`OFFICE_COWORKING`)
- **Primary 4-tile grid:** Carpet / Super Built-Up Area (with explicit area basis), Workstations / Seats (from dynamic fields), Private Cabins (when present), Floor & Fit-out (`Furnished`, `Semi-Furnished`, `Bare Shell`).
- **Secondary highlights:** Parking allocation, facing/corner info, lease/sale purpose pill.
- **Hidden:** Residential `BHK` labels and bedroom counts are strictly omitted.

### 2. Retail, Shops & Showrooms (`RETAIL_SHOWROOM`)
- **Primary 4-tile grid:** Carpet / Built-up Area, Floor Level (highlighting `Ground Floor` frontage when `floorNumber === 0`), Road Width (ft), Facing / Fit-out Status.
- **Secondary highlights:** Parking slots, immediate possession / construction status.
- **Hidden:** Residential `BHK` and bedroom icons are omitted.

### 3. Warehouses, Factories & Industrial (`WAREHOUSE_INDUSTRIAL`)
- **Primary 4-tile grid:** Built-up Area, Plot Area (with Acres secondary readout when applicable), Road Width, Facility Level / Ownership (`Freehold` / `Leasehold`), Parking / Loading Bay.
- **Hidden:** Residential `BHK`, bedrooms, and residential furnishing labels are omitted.

## Commercial Pricing Rendering on Cards
- `PropertyCard` forwards `listingPurposeCode={property.listingPurposeCode}` to `PriceDisplay`.
- **Outright Sale (`BUY`):** Displays formatted INR (`₹4.25 Cr`), optional `Negotiable` indicator, and `₹/sq.ft.` rate.
- **Recurring Commercial Rent / Lease (`LEASE` / `RENT`):** Displays formatted monthly tariff with `/ month` (`₹2.45 L / month`) and monthly unit rate (`₹98 / sq.ft. / mo`).
- **Zero / Undisclosed Price:** Renders `"Price on Request"` cleanly instead of `₹0`.

## Verification Evidence
Covered by automated unit and DOM tests in [`tests/phase22-commercial-and-land.test.tsx`](../../../tests/phase22-commercial-and-land.test.tsx) (`Office lease card`, `Retail ground-floor card`, `Warehouse/Industrial card`) and regression-verified against residential cards in [`tests/property-results-favorites-admin.test.ts`](../../../tests/property-results-favorites-admin.test.ts).

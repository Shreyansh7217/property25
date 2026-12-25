# 10 — Plot Card & Plot Details System

## Core Implementation Files
- [`src/lib/property/card-specs.ts`](../../../src/lib/property/card-specs.ts)
- [`src/components/property/detail/property-specifications-section.tsx`](../../../src/components/property/detail/property-specifications-section.tsx)
- [`src/components/property/detail/property-price-area-breakdown.tsx`](../../../src/components/property/detail/property-price-area-breakdown.tsx)
- [`src/components/loading/category-skeletons.tsx`](../../../src/components/loading/category-skeletons.tsx) (`PlotDetailsSkeleton`)

## Plot Listing Card Specification (`PLOT_LAND`)
- **Primary Specs Rendered:**
  1. **Plot Area:** Displays exact area in sq.ft. (or stated unit) AND automatically appends the exact **Acres** equivalent (`1 Acre = 43,560 sq.ft.`) for parcels `≥ 4,356 sq.ft.` (0.10 Acre+).
  2. **Road Width:** Displays disclosed approach road width (`e.g., 40 ft Road`).
  3. **Facing:** Cardinal plot orientation (`East`, `North-East`, etc.) when disclosed.
  4. **Ownership:** `Freehold`, `Leasehold`, `Power of Attorney`, etc.
- **Strictly Excluded from Plot Cards:** BHK configuration, bedrooms, bathrooms, floor numbers, and interior furnishing status are NEVER rendered on plot/land cards.

## Plot Details Experience (`PLOT_LAND`)
1. **Semantic Specification Groups:**
   - `Plot Area, Dimensions & Road Access`
   - `Land Classification & Boundary Details`
   - `Ownership, Approvals & Possession`
2. **Truthful Plot Dimensions Summary (`data-testid="plot-dimensions-summary"`):**
   - Renders ONLY when the advertiser has provided a real `plot_dimensions` dynamic field value (never fabricates length × breadth from area alone).
   - Displays a crisp architectural diagram block showing the disclosed dimensions alongside the explicit non-cadastral disclaimer: `"Dimensions reflect advertiser disclosure and are not a certified cadastral survey or revenue map."`
3. **Agricultural & Farm Land Statutory Notice (`isAgriculturalLand`):**
   - Automatically triggers when subtype is `agricultural-land` or `farm-land`, warning buyers that statutory **CLU (Change of Land Use) / NA (Non-Agricultural)** conversion and state-specific agricultural ownership rules apply.
4. **Loading Skeleton (`PlotDetailsSkeleton`):**
   - Dedicated skeleton matching plot hero, land area/dimensions panel, and contact card with zero residential bedroom/floor placeholders.

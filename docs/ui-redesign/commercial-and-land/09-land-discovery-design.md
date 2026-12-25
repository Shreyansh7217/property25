# 09 — Land & Plots Discovery Design

## Scope Covered
Redesigned [`/categories/land-plots`](../../../src/app/(public)/categories/[categorySlug]/page.tsx) and created the interactive verified measurement preview [`LandAreaQuickConverter`](../../../src/components/discovery/land-area-quick-converter.tsx).

## Key Design & Functional Highlights
1. **Land-Focused Hero & Intent Filter Console:**
   - Headline: `"Find the right land for your plans"` (`7 Supported Asset Types · Buy · Lease`).
   - Segmented `Buy / Lease` switcher (hides residential `Rent` and `BHK` controls, noting `"Plots & land filters — residential BHK hidden"`).
   - City selector and Land Category dropdown (`Residential Plot`, `Commercial Plot`, `Commercial Land`, `Agricultural Land`, `Farm Land`, `Industrial Plot`, `Other Land`).
2. **Visual Land Classification Discovery Grid (`4+3` Desktop, `2`-Column Mobile):**
   - Every supported land classification links directly into `/properties?purpose=buy&category=land-plots&type=<slug>`.
   - Explicit illustrative-media note clarifies category imagery represents asset classes rather than specific parcels.
3. **Interactive Verified `LandAreaQuickConverter` (`data-testid="land-area-quick-converter"`):**
   - Embedded directly on `/categories/land-plots` and `/categories/industrial`, powered by `EXTENDED_AREA_UNITS_CATALOG` (`src/lib/calculators/area-and-yield-engine.ts`).
   - Supports 13 verified units: standard pan-India units (`Sq.Ft.`, `Sq.Yd. / Gaj`, `Sq.M.`, `Acre`, `Hectare`) + state-explicit regional revenue units (`Guntha`, `Ground`, `Cent`, `Punjab/Haryana Marla`, `Punjab/Haryana Kanal`, `West Bengal Katha`, `UP/NCR Pucca Bigha`, `Rajasthan Pucca Bigha`).
   - Automatically surfaces a prominent state-explicit regional advisory banner whenever a regional unit (e.g., Bigha/Marla/Katha) is selected, linking to `/resources/area-converter`.
4. **Truthful Empty Inventory State & Cross-Category Links:**
   - Explicitly states `"No active land / plots listings are currently published"` when live count is `0`, never injecting unrelated apartments.
   - Provides adjacent links to Commercial, Warehouses & Industrial, and Coworking plus 12 Indian city deep-links.
5. **Land-Calibrated Budget Buckets & Statutory Land-Use Notice:**
   - Plot-appropriate budget ranges (`Under ₹50 L`, `₹50 L – ₹1.5 Cr`, `₹1.5 Cr – ₹5 Cr`, `Above ₹5 Cr`) plus Lease/Rent tab.
   - Calm statutory verification notice explaining that agricultural or farm land cannot automatically be used for residential or commercial construction without formal **CLU / NA conversion** approval from the local revenue authority.

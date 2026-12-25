# 02 — Category Capability Matrix

Centralized in [`src/lib/marketplace/category-capabilities.ts`](../../../src/lib/marketplace/category-capabilities.ts) via `resolveAssetPresentationProfile()`, `isRecurringLeaseOrRentListing()`, `resolveCategoryLandingPresentation()`, and `getContextualSearchQuickLinks()`.

## Asset Presentation Capability Matrix

| Asset Profile | Trigger Categories / Slugs | Supports BHK? | Primary Card Specs | Pricing & Finance Behavior | Regulatory / Due-Diligence Disclosure |
|---|---|---|---|---|---|
| `OFFICE_COWORKING` | `COMMERCIAL_OFFICE`, `CO_WORKING`, `office-space`, `business-centre`, `commercial-building`, `coworking` subtypes | **No** | Carpet/SBA, Seats, Cabins, Floor, Fit-out, Parking | Sale: Total INR + `₹/sq.ft.` + EMI estimator. Rent/Lease: `/ month` + `₹/sq.ft. / mo` + Lock-in & Lease Terms (NO EMI) | Commercial zoning, OC, fire NOC, fit-out & GST billing disclosure |
| `RETAIL_SHOWROOM` | `COMMERCIAL_SHOP`, `commercial-shop`, `showroom`, `retail-space` | **No** | Carpet Area, Floor/Ground Floor, Road Width, Facing, Fit-out, Parking | Sale: Total INR + `₹/sq.ft.`. Rent/Lease: `/ month` + `₹/sq.ft. / mo` + Lock-in & Lease Terms (NO EMI) | Commercial zoning, trade license, signage & municipal NOC disclosure |
| `WAREHOUSE_INDUSTRIAL` | `INDUSTRIAL`, `warehouse`, `factory`, `industrial-shed`, `manufacturing-facility`, `logistics-facility` | **No** | Built-up Area, Plot Area (with Acres), Road Width, Level, Ownership, Parking | Sale vs Lease/Rent recurring tariff; Land Area Converter surfaced on hub | Independent verification of clear height, floor loading, kVA/kW load, Fire NOC & PCB consents |
| `PLOT_LAND` | `PLOT`, `LAND_PLOTS`, `residential-plot`, `commercial-plot`, `commercial-land`, `agricultural-land`, `farm-land`, `industrial-plot`, `other-land` | **No** | Plot Area (+ Acres if ≥ 4,356 sq.ft.), Road Width, Facing, Ownership (Zero BHK/bathrooms/furnishing) | Sale/Lease pricing + exact area unit display + Land Area Quick Converter | Title deeds, zoning & non-cadastral plot dimension disclaimer; explicit **CLU / NA conversion** notice for agricultural/farm land |
| `PG_COLIVING` | `PG_COLIVING`, `boys-pg`, `girls-pg`, `unisex-pg`, `hostel`, `coliving` | **No** | Monthly tariff, occupancy & furnishing | Always recurring `/ month` | House rules & deposit confirmation |
| `RESIDENTIAL` | `RESIDENTIAL` apartments, villas, builder floors, independent houses | **Yes** | BHK, Carpet/SBA, Bathrooms, Furnishing, Floor, Facing, Parking | Sale: Total INR + `₹/sq.ft.` + EMI estimator. Rent: `/ month` | RERA / OC / advertiser disclosure (unchanged from Prompts 16–21) |

## Recurring Tariff Determination (`isRecurringLeaseOrRentListing`)
Resolves a critical Phase 22 bug where `transactionType === "COMMERCIAL"` with `listingPurposeCode === "LEASE"` was previously classified as an outright purchase.
- Returns `true` when `transactionType === "RENT" || "PG"` OR `listingPurposeCode === "RENT" || "LEASE"` OR `categoryCode === "COWORKING" || "PG_COLIVING"`.
- Ensures consistent `/ month`, `₹/sq.ft. / mo`, lease term display, and Home Loan EMI hiding across `PriceDisplay`, `PropertyCard`, `PropertyDetailHero`, and `PropertyPriceAreaBreakdown`.

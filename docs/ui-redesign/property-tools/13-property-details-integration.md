# 13 — Property Details & Land Hub Calculator Integrations

All existing property detail and category hub calculator integrations were inspected, visually unified, and verified live without breaking any route or prefill contract.

## 1. Sale Property Detail Page Inline EMI Calculator (`PropertyEMICalculator`)
- **File:** [`src/components/property/detail/property-emi-calculator.tsx`](../../../src/components/property/detail/property-emi-calculator.tsx)
- **Live Verification:** Inspected and captured on `/property/lodha-world-towers-worli-mumbai` (`docs/ui-redesign/property-tools/screenshots/final/pdp-emi-integration-1440.png`).
- **Behavior Verified:**
  - Prefills asking price (`₹14.85 Cr`) cleanly while defaulting to `20%` down payment (`₹2.97 Cr`), `₹11.88 Cr` loan principal, `8.5%` rate, `20 years` → `₹10,30,974 / mo` — clearly distinguishing property price from loan amount.
  - Uses Radix `<Slider>` + numeric inputs + `Reset` + deep link (`Full Amortization & EMI Calculator ↗`) passing `?price=...&title=...&slug=...` into `/resources/emi-calculator`.
  - **Phase 23 Pass 2 Brand Alignment:** Corrected the proportional bar colors so **Burgundy Prime (`#6B0F29`) = Principal** and **Slate Blue (`#2F4A64`) = Interest**, matching the standalone EMI Calculator donut and annual bars 100%.
  - **Lease Protection Preserved:** Hidden automatically on residential rental and commercial lease listings (`isRecurringLeaseOrRentListing()`).

## 2. Property Detail Contextual Tools Strip (`PropertyPriceAreaBreakdown`)
- **File:** [`src/components/property/detail/property-price-area-breakdown.tsx`](../../../src/components/property/detail/property-price-area-breakdown.tsx)
- Prefills and links cleanly to:
  - `/resources/emi-calculator` (sale listings)
  - `/resources/buying-cost-calculator` & `/resources/down-payment-calculator` (sale listings)
  - `/resources/rental-yield-calculator` (rental listings)
  - `/resources/area-converter` (all listings including plots/land with prefilled area value and area type)

## 3. Land & Industrial Hubs Quick Converter (`LandAreaQuickConverter`)
- **File:** [`src/components/discovery/land-area-quick-converter.tsx`](../../../src/components/discovery/land-area-quick-converter.tsx)
- Embedded on `/categories/land-plots` and `/categories/industrial`, powered by the exact same `EXTENDED_AREA_UNITS_CATALOG` and deep-linking to `/resources/area-converter` (`Full Area Converter →`).

## 4. Legacy `/tools` & `/tools/[slug]` Redirects
- Verified live in Playwright: `/tools/emi-calculator` permanently redirects cleanly to `/resources/emi-calculator` without breaking bookmarks or external links.

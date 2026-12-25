# 07 — Location and Pricing Integration (Phase 24)

## Pan-India Cascading Location Architecture (Step 3)
Preserves all existing location endpoints and privacy contracts while improving desktop grid readability (`sm:grid-cols-2` inside the focused 6-column form card):
- **State / Union Territory Selector (`GET /api/locations/states`):** All 28 States + 8 Union Territories grouped cleanly with city counts.
- **District Selector (`GET /api/locations/districts`):** Optional filter populated dynamically upon selecting a State/UT.
- **City / Town / PIN Search (`GET /api/locations/cities`):** Debounced autocomplete search for any Indian town or 6-digit PIN code.
- **Verified Locality Selector + Manual Entry Fallback (`GET /api/locations/localities`):** Supports selecting verified localities/sub-localities OR entering a custom locality/area name (`customLocalityName`) seamlessly without overwriting explicit selections during searches.
- **Society / Building / Project Name & 6-Digit PIN Code:** Captured for public location summary.
- **Private Street / Flat Address (`#posting-private-address`):** Clearly highlighted in a warm Ivory Creme callout with a Burgundy Prime Lock icon — explicitly stating: *"Full Street / Flat Address (Private — Never Shown Publicly)"*. Public pages render only City, Locality, Sector, Society, and PIN summary.
- **Optional WGS84 Coordinates:** Latitude and Longitude numeric inputs preserved cleanly.

## Transparent INR Pricing & Rate Helper (Step 5)
- **Context-Aware Primary Input:** Labels switch automatically between `Total Asking Price (INR) *` (`BUY`) and `Monthly Rent / Lease Tariff (INR) *` (`RENT` / `LEASE`).
- **Live Indian Currency Preview Box (`bg-warm/80`):** Displays compact Indian notation (`₹2.45 Cr` / `₹85 Lakh`) alongside exact full Indian comma formatting (`₹2,45,00,000`) in `tabular-nums`.
- **Automatic Per-Sq.Ft. Rate Calculation (`formatPricePerSqft`):** Computes live `₹/sq.ft.` automatically on `BUY` listings using Carpet → Super Built-up → Built-up → Plot area priority.
- **Supporting Pricing Metadata:** Payment frequency (`ONE_TIME`, `MONTHLY`, `YEARLY`), optional Security Deposit, optional Monthly Maintenance, Possession Status (`READY_TO_MOVE`, `UNDER_CONSTRUCTION`, `NEW_LAUNCH`), optional Available From date, optional RERA Registration Identifier, and `Quoted price is negotiable` checkbox.

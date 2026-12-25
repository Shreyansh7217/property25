# 10 — Property Pricing & Area Validation

All pricing and area values follow existing Zod schemas (`propertyPostingMutationSchema`) and Indian formatting utilities (`formatIndianPrice()`, `formatAreaSqft()`, `formatPricePerSqft()`).

- **Sale vs. Rent / Lease Clarity:** Sale listings render Indian Lakh/Crore compact pricing (`₹2.15 Cr`, `₹1.12 Cr`); Rent/Lease listings explicitly append `/ mo` (`₹54,000 / mo`) and expose security deposit, monthly maintenance, and negotiable flags without converting rent into sale prices.
- **Missing Price Honesty:** Unset prices (`price <= 0`) display `"Price not set"` rather than fabricating `₹0`.
- **Area Unit Integrity:** Stored square-foot values (`carpetAreaSqft`, `builtUpAreaSqft`, `superBuiltUpAreaSqft`, `plotAreaSqft`) are preserved faithfully without silent unit conversion; `pricePerSqft` is shown only when derived from known area basis.
- **No Unauthorized Pricing Changes:** Editing property prices never auto-triggers listing promotions or alters Self-Owner `₹99` / `₹149` rules.

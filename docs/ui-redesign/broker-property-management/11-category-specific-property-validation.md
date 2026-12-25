# 11 — Category-Specific Property Validation

## 1. Real Schema-Backed Validation (`PropertyPostingWizard` & APIs)

Property25 preserves dynamic category-aware validation across all supported property categories:
- **Residential (Apartment, Villa, Independent House, Builder Floor, Studio, Penthouse, PG/Co-living):** Validates bedrooms/BHK configuration, bathrooms, furnishing, carpet/built-up area, floor details, and transaction purpose (`SALE`, `RENT`, `LEASE`, `PG`).
- **Commercial (Office Space, Retail Shop, Showroom, Warehouse, Industrial Shed, Co-working):** Hides irrelevant residential bedroom counts (mirrored cleanly in `BrokerPropertyCockpit`, which omits `Configuration` when `bedrooms === null`), validates commercial area, seating/frontage/washroom attributes, and monthly lease vs sale pricing.
- **Plots & Land (Residential Plot, Commercial Land, Agricultural/Industrial Land):** Validates plot area, dimensions/facing, and hides building-only bedroom fields.

---

## 2. Pricing, Area & Honest Completeness Indicators

- **Price Formatting (`formatPropertyPriceSummary`):** Converts positive INR integers into Indian notation (`₹5.4 Cr`, `₹4.6 Lakh / mo`, `₹78,000 / mo`) with full spoken `aria-label` (`₹5,40,00,000`) and displays `"Price pending"` when `price <= 0` (never misleading `"₹0"`).
- **Area Formatting:** Uses `formatAreaSqft()` (`3,420 sq.ft.`) or `"Not set"` when absent.
- **Documented Completeness Checklist (`PropertyCompletenessChecklist`):** Checks 6 verifiable listing fields (`Cover photograph uploaded`, `Listing title provided (>= 8 chars)`, `Asking price configured (> 0)`, `Locality & city location set`, `Property description (>= 30 chars)`, `Area specification recorded`) with an explicit honesty disclaimer: *"Completeness reflects documented listing fields only; publication always requires moderation approval and applicable payment entitlement."* Zero fake AI quality scores exist.

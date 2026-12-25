# 08 — Commercial Property Details Experience

## Core Implementation Files
- [`src/components/property/detail/property-detail-hero.tsx`](../../../src/components/property/detail/property-detail-hero.tsx)
- [`src/components/property/detail/property-price-area-breakdown.tsx`](../../../src/components/property/detail/property-price-area-breakdown.tsx)
- [`src/components/property/detail/property-specifications-section.tsx`](../../../src/components/property/detail/property-specifications-section.tsx)
- [`src/components/loading/category-skeletons.tsx`](../../../src/components/loading/category-skeletons.tsx) (`CommercialDetailsSkeleton`)

## Commercial PDP Capabilities
1. **Asset-Aware Hero & Pricing (`PropertyDetailHero`):**
   - Uses `isRecurringLeaseOrRentListing()` so commercial `LEASE` and `RENT` listings display `/ month` and `₹/sq.ft. / mo` cleanly instead of misleading outright sale formatting.
   - Surfaces Carpet / Built-Up Area, Fit-out Status, Workstations/Cabins or Ground-Floor Retail visibility, Floor Level, and Parking in the key summary strip without residential BHK terminology.
2. **Commercial Pricing, Lease Terms & Finance Discipline (`PropertyPriceAreaBreakdown`):**
   - **Commercial Lease (`LEASE` / `RENT`):**
     - Renders heading `"Disclosed Commercial Lease Terms"` with `"Monthly Lease Tariff (Recurring)"`, `"Monthly Rate per Sq.Ft."`, `"Security Deposit"`, `"Maintenance"`, and extracts dynamic `"Lock-in Period"` and `"Lease Terms"` when supplied by the advertiser.
     - **Explicitly omits the Home Loan EMI Calculator** on leased/rented commercial properties (tested and verified in `phase22-commercial-and-land.test.tsx`).
   - **Commercial Outright Purchase (`BUY`):**
     - Renders `"Commercial Pricing & Area Breakdown"` with total price, `₹/sq.ft.` rate, area breakdown (`Carpet`, `Super Built-up`, `Built-up`), and preserves the optional EMI financing estimator.
3. **Structured Commercial Specifications (`PropertySpecificationsSection`):**
   - Dynamic semantic section titles driven by `resolveAssetPresentationProfile()`:
     - **Office / Coworking:** `Space & Area Information`, `Workplace & Fit-Out Specifications`, `Building, Ownership & Availability`.
     - **Retail / Showroom:** `Retail Space & Visibility`, `Fit-Out & Customer Access`, `Building, Ownership & Availability`.
     - **Warehouse / Industrial:** `Facility Scale & Dimensions`, `Infrastructure, Power & Access`, `Ownership, Compliance & Availability`.
   - Renders `Washrooms` instead of residential `Bathrooms` for commercial profiles where applicable.
   - Surfaces a calm `category-regulatory-disclosure` advisory reminding buyers/tenants to independently verify OC, zoning, Fire NOC, structural load, and lease covenants.
4. **Loading Architecture (`CommercialDetailsSkeleton`):**
   - Dedicated layout-matched loading skeleton with Property25 warm Ivory Creme / Soft Gray tokens (`bg-surface`, `border-border`) matching commercial hero, lease breakdown, and sticky enquiry rail proportions.

# 07 — Category-Specific Filter Architecture

## Core Implementation Files
- [`src/components/search/advanced-search-workspace.tsx`](../../../src/components/search/advanced-search-workspace.tsx)
- [`src/components/discovery/category-and-browse-ui.tsx`](../../../src/components/discovery/category-and-browse-ui.tsx)
- [`src/lib/marketplace/category-capabilities.ts`](../../../src/lib/marketplace/category-capabilities.ts)

## Key Architectural Improvements
1. **Eliminated Residential Quick-Preset Leakage:**
   - Previously, the search top strip rendered hardcoded `"2 BHK Apartments"` and `"3 BHK Homes"` presets regardless of active category.
   - Now powered by `getContextualSearchQuickLinks(catSlug, filters.city)`:
     - **Commercial:** `Office Spaces`, `Retail Shops`, `Showrooms`, `Commercial Plots`.
     - **Industrial:** `Warehouses`, `Industrial Sheds`, `Factories`, `Industrial Plots`.
     - **Coworking:** `Managed Offices`, `Private Cabins`, `Dedicated Desks`, `Meeting Rooms`.
     - **Land / Plots:** `Residential Plots`, `Commercial Plots`, `Industrial Plots`, `Agricultural Land`.
     - **Residential:** Preserves `2 BHK Apartments`, `3 BHK Homes`, `Ready to Move`, `Furnished Rentals`.
2. **Bespoke Category Search Intro Copy:**
   - Replaced the generic `"Explore available homes, commercial spaces, and plots..."` search subheading with category-tailored commercial, industrial, coworking, and land/plots descriptions whenever a non-residential category is selected.
3. **BHK Filter Visibility Guard:**
   - Confirmed `BHK Configuration` sidebar accordion and mobile drawer controls are completely hidden for `commercial`, `industrial`, `coworking`, `land-plots`, and `pg-coliving`, while remaining fully intact for `residential`.
4. **Land & Commercial Sidebar Controls:**
   - `Property Type` dynamically renders only the active category's live taxonomy subtypes (`Office Space`, `Commercial Plot`, `Commercial Shop`, `Commercial Land`, `Showroom`, `+4` on Commercial; `Residential Plot`, `Commercial Plot`, `Commercial Land`, `Agricultural Land`, `Farm Land`, `+2` on Land/Plots).
   - `Purchase Budget (INR)` / `Monthly Rent / Lease Budget` adapts dynamically to selected transaction intent (`Buy` vs `Rent` vs `Lease`).
   - `Plot Area & Dimensions` accordion surfaces area unit tabs (`Sq.Ft.`, `Sq.Yd.`, `Sq.M.`, `Acres`) cleanly on `land-plots`.
5. **URL State Consistency & Mobile Drawer:**
   - Verified via Playwright that clicking `Lease` → `Explore` on `/categories/commercial` navigates cleanly to `/properties?purpose=lease&category=commercial`.
   - Verified on `390×844` mobile that the commercial Radix filter drawer opens cleanly (`0px` overflow), renders category-scoped filters, and dismisses reliably via `Escape`.

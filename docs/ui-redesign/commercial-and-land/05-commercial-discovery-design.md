# 05 — Commercial Discovery Design

## Scope Covered
Redesigned the public commercial real estate discovery hubs at:
- [`/categories`](../../../src/app/(public)/categories/page.tsx)
- [`/categories/commercial`](../../../src/app/(public)/categories/[categorySlug]/page.tsx)
- [`/categories/industrial`](../../../src/app/(public)/categories/[categorySlug]/page.tsx)
- [`/categories/coworking`](../../../src/app/(public)/categories/[categorySlug]/page.tsx)

## Key Architectural Decisions
1. **Bespoke Asset-Class Heroes (`DiscoveryPageHeader` + `resolveCategoryLandingPresentation`):**
   - Commercial: `"Find the right space for your business"` (`9 Supported Asset Types · Buy · Rent · Lease`) with architectural corporate facade visual.
   - Industrial: `"Warehouses, factories & industrial spaces"` (`7 Supported Asset Types · Buy · Rent · Lease`) with logistics hub visual.
   - Coworking: `"Coworking desks, private cabins & managed offices"` (`6 Supported Asset Types · Lease · Rent`) with modern managed workspace visual.
2. **Integrated Quick Filter Console (`CategoryQuickFilters`):**
   - Segmented `Buy / Rent / Lease` selector driven strictly by `category.allowedPurposes` (Coworking displays only `Lease / Rent`, never `Buy`).
   - Explicit helper caption: `"Commercial & lease filters — residential BHK hidden"`.
   - Custom-chevron `rounded-[10px]` city, subtype, and possession selects (`h-11`), submitting cleanly into `/properties?purpose=...&category=...`.
3. **Balanced Visual Subtype Grids (Zero Orphan Rows):**
   - Commercial (`9` subtypes) renders as an exact `3×3` desktop grid (`grid-cols-2 gap-4 sm:grid-cols-3`) with `4:3` architectural visuals and concise asset-specific taglines.
   - Coworking (`6` subtypes) renders as an exact `3×2` desktop grid (`sm:grid-cols-3`).
   - Industrial (`7` subtypes) renders as a clean `4+3` desktop grid (`lg:grid-cols-4`).
   - Every visual subtype grid carries the honest caption: `"Category visuals illustrate typical asset classes and do not represent photographs of specific individual listings."`
4. **Honest Zero-Substitution Inventory Section:**
   - Displays live moderation-approved listings when available; when count is `0`, clearly states no active listings are published for that category with `"Post Commercial / Industrial / Coworking Property"` + `"All Categories"` + `"Explore All Properties"` recovery actions — never substituting residential listings.
5. **Cross-Category & Geographic Discovery:**
   - Adjacent asset-class jump cards (Commercial ↔ Industrial ↔ Coworking ↔ Plots & Land).
   - 12 supported city deep-links (`/properties?purpose=...&category=...&city=...`).
   - Category-aware `BrowseByBudget` supporting Purchase (`Under ₹1 Cr`, `₹1 Cr – ₹3 Cr`, `₹3 Cr – ₹10 Cr`, `Above ₹10 Cr`) and Lease/Rent (`Under ₹50,000 / mo`, `₹50K – ₹1.5 L / mo`, `₹1.5 L – ₹5 L / mo`, `Above ₹5 L / mo`) tabs.
   - Calm commercial due-diligence notice (zoning, OC, fire NOC, lease covenants, GST/lock-in verification).

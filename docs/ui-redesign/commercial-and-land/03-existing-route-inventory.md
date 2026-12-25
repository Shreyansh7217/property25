# 03 — Existing Route Inventory

All existing routes, query parameters, redirects, API contracts, and dashboard boundaries were preserved intact without breaking legacy links.

## Public Discovery & Search Routes Audited & Upgraded
| Route | Purpose | Phase 22 Status |
|---|---|---|
| `/categories` | Master Property Categories Directory (`6` asset classes) | Upgraded: Architectural hero, commercial/land quick-jump bar, `BreadcrumbList` + `ItemList` JSON-LD |
| `/categories/commercial` | Commercial Real Estate Hub (`9` subtypes) | Upgraded: `3×3` visual subtype grid, Lease/Rent/Buy segmented console, budget ranges, due-diligence notice, JSON-LD |
| `/categories/industrial` | Warehouses & Industrial Hub (`7` subtypes) | Upgraded: `4+3` visual subtype grid, Land Area Quick Converter, industrial compliance notice, JSON-LD |
| `/categories/coworking` | Coworking & Managed Offices Hub (`6` subtypes) | Upgraded: `3×2` visual subtype grid, monthly lease tariff budgets, workspace GST/lock-in notice, JSON-LD |
| `/categories/land-plots` | Land & Plots Hub (`7` subtypes) | Upgraded: `4+3` visual subtype grid, Land Area Quick Converter, CLU/NA land conversion advisory, JSON-LD |
| `/categories/residential` | Residential Hub (`12` subtypes) | Preserved cleanly with upgraded shared `DiscoveryPageHeader` & `CategoryQuickFilters` |
| `/categories/pg-coliving` | PG & Co-living Hub (`6` subtypes) | Preserved cleanly with upgraded shared header & filters |
| `/categories/[categorySlug]` (not found) | Invalid/inactive category fallback (`not-found.tsx`) | Upgraded with locked Property25 styling and recovery CTAs |
| `/properties?category=commercial&...` | Commercial Search & Filtering Workspace | Upgraded: Contextual Quick Links, bespoke intro copy, zero residential BHK leakage, commercial cards |
| `/properties?category=industrial&...` | Industrial Search & Filtering Workspace | Upgraded: Contextual Quick Links, bespoke intro copy, industrial card specs |
| `/properties?category=coworking&...` | Coworking Search & Filtering Workspace | Upgraded: Contextual Quick Links, monthly tariff awareness |
| `/properties?category=land-plots&...` | Land & Plots Search & Filtering Workspace | Upgraded: Contextual Quick Links, Plot Area & Dimensions filters, plot card specs |
| `/property/[slug]` | Universal Public Property Details Page | Upgraded: Asset-aware hero pricing, lease-terms breakdown, category-grouped specs, plot dimensions block, regulatory advisory |
| `/resources/area-converter` | Full Land Area Converter Utility | Preserved & deep-linked from `LandAreaQuickConverter` (targeted for full suite upgrade in Prompt 23) |

## Preserved Backend APIs (Zero Schema or Contract Changes)
- `GET /api/properties/search` and `GET /api/search/properties`
- `GET /api/taxonomy/categories`
- `GET /api/properties/[slug]`, `/contact-reveal`, `/related`, `/compare`
- `POST /api/enquiries`, `POST /api/leads` (lead routing, consent, RBAC, and public read-only lock mode unchanged)

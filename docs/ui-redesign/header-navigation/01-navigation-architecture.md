# Property25 — Phase 06 Production Navigation Architecture

**Phase:** 06 / 50 — Production Public Header, Marketplace Navigation, Mega Menus, Location Selector, Account Navigation & Mobile Experience  
**Date:** December 2026  
**Source of Truth:** [`src/lib/constants/public-navigation.ts`](../../../src/lib/constants/public-navigation.ts), [`src/components/layout/site-header.tsx`](../../../src/components/layout/site-header.tsx), [`src/components/navigation/responsive-navigation.tsx`](../../../src/components/navigation/responsive-navigation.tsx)

---

## 1. Selected Composition: Concept C (Single-Row Signature Commercial Header)

Three full-palette compositions were rendered side-by-side in [`concept-comparison/index.html`](./concept-comparison/index.html) (`header-concepts-comparison-1440.png`) and evaluated against Phase 03's Prototype H1 baseline:

| Concept | Structure | Desktop Height | Verdict | Rationale |
|---|---|---|---|---|
| **Concept A** | Single-row commercial header | 72px | Baseline reference | Strong horizontal efficiency, matches Phase 03 H1 skeleton, but boxed controls and flat active pills lack architectural hierarchy. |
| **Concept B** | Two-row marketplace header (utility + Ivory category bar) | 108px (64+44px) | **Rejected** | Consumes 36px extra above-the-fold height, feels heavy while sticky on search results, and visually duplicates homepage search intent tabs. |
| **Concept C** | Single-row signature commercial header + structured 4-column mega menus | **76px desktop (`xl:`) / 72px tablet (`sm:`) / 64px mobile** | **Selected & Implemented** | Preserves Phase 03 H1 first-viewport efficiency while adding hairline brand-to-location divider, unified `10px` rounded controls, Ivory Creme location pill, full-height Burgundy active indicator, structured 3–4 column mega menus with Slate Blue eyebrows, and clear `Account` trigger at `1280px+`. |

---

## 2. Information Architecture & Real Route Mapping

Every visible header link resolves to a verified App Router route in `src/app/(public)/`. Zero placeholder links (`href="#"`), zero fabricated property counts, and zero unsupported categories exist.

### Top-Level Header Slots (Desktop `>= 1280px`)
1. **Left Brand Zone:** Official `property25` mark + wordmark (`/` via `BrandIdentity`) -> `1px` Soft Gray vertical divider -> Global `CitySelector` trigger (`All India` or active city).
2. **Center Primary Discovery (`Primary Marketplace Navigation`):**
   - **Buy** (`/search?intent=buy`) + Mega Menu (`Buy menu`)
   - **Rent** (`/search?intent=rent`) + Mega Menu (`Rent menu`)
   - **Commercial** (`/search?intent=commercial`) + Mega Menu (`Commercial menu`)
   - **New Projects** (`/search?intent=projects`) + Mega Menu (`New Projects menu`)
   - **Explore** (button disclosure for secondary marketplace directories, calculators, guides, and professional entry points)
3. **Right Utility & Conversion Zone:**
   - **Saved Properties** (`SavedPropertiesControl` — rendered conditionally when `showSavedProperties` is enabled for authenticated accounts; lazy-fetches `/api/account/saved-properties` strictly on dialog open)
   - **Notifications** (`GlobalNotificationBell` — rendered for authenticated users via `Popover`)
   - **Account Menu** (`HeaderAccountMenu` — guest `Log in` / `Register` / `Broker Partner Sign In`; authenticated initials avatar + role badge + role-scoped dashboard/enquiries/leads/profile/settings/support + `SignOutButton`)
   - **Primary Conversion CTA:** `Post Property` (`/post-property`, Burgundy Prime `#6B0F29`) — preserves `List Your Property` in `publicLaunchMode` and `Register Now` if `publicWaitlistMode` is explicitly enabled via env.

### Mega Menu Group Taxonomy
| Section | Column 1 (Icons) | Column 2 (Clean Text / Icons) | Column 3 (Popular Markets) | Column 4 (Ivory Creme Feature Card) | Footer Strip |
|---|---|---|---|---|---|
| **Buy** | Residential types (`Apartments & Flats`, `Independent Houses`, `Builder Floors`, `Independent Villas`, `Residential Plots`, `Plots / Land`) | Buying preferences (`Ready-to-Move Homes`, `Under-Construction Homes`, `New Residential Projects`, `All Properties for Sale`, `Affordability Calculator`) | Popular buy markets (`Bengaluru`, `Mumbai`, `Delhi NCR`, `Pune`, `Hyderabad`) | **Buyer Planning Tool:** Home Loan EMI Calculator (`/resources/emi-calculator`) | Market scope + `Browse all Buy listings →` |
| **Rent** | Residential rentals (`Apartments for Rent`, `Independent Houses`, `Builder Floors`, `Villas for Rent`, `PG / Co-living`) | Furnishing & rental options (`Furnished`, `Semi-Furnished`, `Unfurnished`, `Commercial Rentals`) | Popular rental markets (`Bengaluru`, `Mumbai`, `Delhi NCR`, `Pune`, `Hyderabad`) | **Rental Analysis:** Rental Yield Calculator (`/resources/rental-yield-calculator`) | Market scope + `Browse all Rent listings →` |
| **Commercial** | Commercial property types (`Office Spaces`, `Retail Shops`, `Showrooms`, `Warehouses`, `Industrial Properties`, `Coworking Spaces`, `Commercial Land`) | Transaction intent (`Buy`, `Rent`, `Lease`, `All Commercial Properties`) | Major commercial hubs (`Bengaluru`, `Mumbai`, `Delhi NCR`, `Pune`, `Hyderabad`) | **Market Directory:** Browse by City (`/cities`) | Market scope + `Browse all Commercial listings →` |
| **New Projects** | Projects by stage (`New Launches`, `Under-Construction`, `Ready-to-Move`, `All Residential Projects`) | Discover developments (`Developer Directory`, `Residential Societies`, `Cities & Localities`) | Projects by city (`Bengaluru`, `Mumbai`, `Delhi NCR`, `Pune`, `Hyderabad`) | **Market Intelligence:** Price Trends & Insights (`/market-intelligence/trends`) | Market scope + `Browse all New Projects listings →` |
| **Explore** | Discover locations (`Property Services`, `Explore Cities & Localities`, `Property Categories`, `Residential Societies`, `Compare Properties`, `Compare Localities`) | Property calculators (`Property Calculators`, `Home Loan EMI & Prepayment`, `Buying Cost & Stamp Duty`, `Stamp Duty Estimator`, `Affordability`, `Land Area Converter`, `Rental Yield`) | Guides & support (`Real Estate Guides`, `Market Blog & Articles`, `Help Center`, `Contact Us`, `FAQ`, `About Property25`) | For professionals (`Broker Onboarding`, `Broker Sign In`, `Listing Plans & Pricing`, `Home Loan Assistance`) | — |

### Dynamic City Scoping & CMS Override Preservation
- `hrefForCity(href, city)` appends `city=<encoded>` to `/search`, `/properties`, and `/projects` links that do **not** already specify an explicit `city=` query parameter, ensuring popular market shortcuts keep their target city while category/stage links dynamically inherit the selected city.
- `getMarketplaceNavigation(published)` preserves published CMS overrides, filters out disabled items (`disabledHrefs`), hides direct `/admin` and `/dashboard` entries from the public nav bar, and balances supporting links into a maximum 4-column desktop grid.
- `activeMarketplaceSection` resolves active Burgundy indicators across `/search`, `/properties`, `/projects`, `/developers`, `/societies`, `/cities`, `/categories`, `/compare`, `/localities/*`, `/market-intelligence/*`, `/resources/*`, `/guides/*`, `/blog/*`, `/help/*`, `/faq`, `/contact`, `/home-loans`, `/pricing`, and `/tools`.

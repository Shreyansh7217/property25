# 01 — Complete Public Route Inventory

**Phase:** Property25 Super Master Prompt 25/50 (Final Public-Facing Marketplace Experience)  
**Scope:** Full production App Router inventory under `src/app/(public)/` and root error boundaries (`src/app/not-found.tsx`, `src/app/error.tsx`).

## 1. Core Marketplace & Discovery Routes

| Route | Source File | Rendering | Purpose |
| --- | --- | --- | --- |
| `/` | `src/app/(public)/page.tsx` | Dynamic SSR | Signature Property25 homepage: hero, intelligent search, featured inventory, categories, cities, corridors, tools, owner/broker conversion, ₹25 early-access card, FAQs |
| `/search` | `src/app/(public)/search/page.tsx` | Dynamic SSR | Unified search results (Buy, Rent, New Projects, Commercial, PG/Co-living, Plots/Land) with List/Grid/Map views, sorting, advanced filters, pagination |
| `/properties` | `src/app/(public)/properties/page.tsx` | Dynamic SSR | Canonical property directory & search entrypoint |
| `/property/[slug]` | `src/app/(public)/property/[slug]/page.tsx` | Dynamic SSR | Full Property Details Page (gallery, floor plans, price/area breakdown, inline EMI, specifications, amenities, locality, enquiry & site visit) |
| `/property/demo/[slug]` | `src/app/(public)/property/demo/[slug]/page.tsx` | Dynamic SSR | Demo listing preview template |
| `/projects` | `src/app/(public)/projects/page.tsx` | Dynamic SSR | New Residential Projects directory with city, possession, budget, BHK, and RERA filters |
| `/projects/[slug]` | `src/app/(public)/projects/[slug]/page.tsx` | Dynamic SSR | Project details, configurations, developer disclosure, and enquiry |
| `/developers` | `src/app/(public)/developers/page.tsx` | Dynamic SSR | Verified developer directory |
| `/developers/[slug]` | `src/app/(public)/developers/[slug]/page.tsx` | Dynamic SSR | Developer profile and associated projects |
| `/cities` | `src/app/(public)/cities/page.tsx` | Dynamic SSR | Pan-India geographic directory across 36 States & UTs (5,055 supported cities & towns) |
| `/cities/[citySlug]` | `src/app/(public)/cities/[citySlug]/page.tsx` | Dynamic SSR | City landing page with locality search, category tiles, active listings, projects, FAQs |
| `/cities/[citySlug]/[localitySlug]` | `src/app/(public)/cities/[citySlug]/[localitySlug]/page.tsx` | Dynamic SSR | Locality landing page |
| `/categories` | `src/app/(public)/categories/page.tsx` | Dynamic SSR | Asset-class category directory (Residential, Commercial, PG/Co-living, Plots/Land, Industrial) |
| `/categories/[categorySlug]` | `src/app/(public)/categories/[categorySlug]/page.tsx` | Dynamic SSR | Category-specific discovery landing |
| `/societies` & `/societies/[slug]` | `src/app/(public)/societies/page.tsx` | Dynamic SSR | Housing society directory and society profile |
| `/compare` & `/localities/compare` | `src/app/(public)/compare/page.tsx` | Dynamic SSR | Side-by-side property and locality comparison workspaces |

## 2. Financial Tools, Listing & Market Utilities

| Route | Source File | Purpose |
| --- | --- | --- |
| `/resources` & `/tools` | `src/app/(public)/resources/page.tsx` | Property Financial Tools Hub |
| `/resources/emi-calculator` | `src/app/(public)/resources/emi-calculator/page.tsx` | Interactive EMI, amortization & prepayment calculator |
| `/resources/affordability-calculator` | `src/app/(public)/resources/affordability-calculator/page.tsx` | Budget & loan eligibility estimator |
| `/resources/rental-yield-calculator` | `src/app/(public)/resources/rental-yield-calculator/page.tsx` | Gross & net rental yield estimator |
| `/resources/area-converter` | `src/app/(public)/resources/area-converter/page.tsx` | Indian regional land unit converter (Sq.Ft., Sq.Yd., Sq.M., Acre, Bigha, Guntha, Cent, Marla, Kanal) |
| `/resources/stamp-duty-calculator` | `src/app/(public)/resources/stamp-duty-calculator/page.tsx` | State-wise stamp duty & registration estimator |
| `/resources/buying-cost-calculator` | `src/app/(public)/resources/buying-cost-calculator/page.tsx` | Total acquisition cost estimator |
| `/resources/down-payment-calculator` | `src/app/(public)/resources/down-payment-calculator/page.tsx` | Down payment & LTV planner |
| `/resources/home-loan-comparison` | `src/app/(public)/resources/home-loan-comparison/page.tsx` | Multi-offer home loan comparison |
| `/post-property` | `src/app/(public)/post-property/page.tsx` | Owner (₹99/30d) & Broker (₹25×min 5) onboarding landing, 9-step wizard, live preview, ₹25 early-access offer |
| `/pricing` | `src/app/(public)/pricing/page.tsx` | Public listing fee disclosures |
| `/home-loans`, `/home-loans/apply`, `/home-loans/applications/[id]` | `src/app/(public)/home-loans/page.tsx` | Home loan discovery & assisted application tracker |
| `/market-intelligence/trends` & `/market-intelligence/valuation` | `src/app/(public)/market-intelligence/` | Market trends & valuation interfaces |

## 3. Corporate, Support, Editorial & Legal Routes (Phase 25 Core Focus)

| Route | Source File | Content Source | Status |
| --- | --- | --- | --- |
| `/about` | `src/app/(public)/[slug]/page.tsx` | CMS / `SEED_CORPORATE_AND_POLICY_CMS_PAGES` | Redesigned in Phase 25 |
| `/how-it-works`, `/for-buyers`, `/for-owners`, `/for-brokers`, `/for-builders`, `/careers` | `src/app/(public)/[slug]/page.tsx` | CMS dynamic renderer (`CmsDynamicPageRenderer`) | Upgraded via shared CMS primitives |
| `/contact` | `src/app/(public)/contact/page.tsx` | `PublicContactSupportView` -> `POST /api/support/tickets` | Redesigned in Phase 25 |
| `/support` | `src/app/(public)/support/page.tsx` | `PublicContactSupportView` | Upgraded via shared Contact component |
| `/report-listing` | `src/app/(public)/report-listing/page.tsx` | `PublicContactSupportView` (`REPORT_LISTING`) | Upgraded via shared Contact component |
| `/help` & `/help/[slug]` | `src/app/(public)/help/page.tsx` | `HelpCenterLandingView` & `EditorialArticleDetailView` | Redesigned in Phase 25 |
| `/faq` | `src/app/(public)/faq/page.tsx` | `FaqExplorerView` | Redesigned in Phase 25 |
| `/blog`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]` | `src/app/(public)/blog/page.tsx` | `BlogLandingView` & `EditorialArticleDetailView` | Redesigned in Phase 25 |
| `/guides` & `/guides/[slug]` | `src/app/(public)/guides/page.tsx` | `GuidesLandingView` & `EditorialArticleDetailView` | Redesigned in Phase 25 |
| `/privacy-policy`, `/terms-and-conditions`, `/cookie-policy`, `/disclaimer`, `/listing-policy`, `/grievance-redressal` | `src/app/(public)/[slug]/page.tsx` | Verbatim legal seed/CMS clauses + `LEGAL_POLICY_LINKS` | Redesigned layout; 100% verbatim copy |
| `/broker/[publicIdentifier]`, `/owner/[publicIdentifier]`, `/agency/[slug]` | `src/app/(public)/` | Public advertiser profiles | Preserved |
| `404 Not Found` & Global Error | `src/app/not-found.tsx`, `src/app/error.tsx` | Branded recovery templates with `property25-theme` + `SiteFooter` | Rebuilt in Phase 25 |

## 4. Public Auth Entrypoints (Explicitly Preserved — Deferred to Prompt 26)

`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/complete-profile`, `/broker/login`, `/broker/onboarding`, `/broker/status`, `/account/access-review`, `/account/restricted`. None of these authentication workflows were altered during Prompt 25.

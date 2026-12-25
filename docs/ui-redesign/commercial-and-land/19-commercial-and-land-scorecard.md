# 19 — Commercial & Land Quality Scorecard (100-Point Evaluation)

Evaluated strictly against the 13 weighted criteria defined in Super Master Prompt 22 Section 72 (Target: `≥ 90/100`).

| # | Dimension | Max | Score | Concrete Evidence |
|---|---|---:|---:|---|
| 1 | **Brand Consistency** | 10 | **9.8** | `5/5` locked palette tokens (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`), `30/30` WCAG AA contrast pairs, cohesive warm ivory editorial surfaces, zero SaaS/template visual noise |
| 2 | **Commercial Discovery Quality** | 10 | **9.6** | Bespoke Commercial (`3×3`), Industrial (`4+3`), and Coworking (`3×2`) hubs, segmented Buy/Rent/Lease consoles, adjacent category jumps, 12-city links, commercial budget tiers, truthful zero-substitution empty states |
| 3 | **Commercial Property Cards** | 10 | **9.5** | Asset-aware `extractPropertyCardSpecs()` for Office/Coworking (carpet, seats, cabins, floor, fit-out), Retail (ground floor, road width, facing), and Warehouse (built-up, plot/acres, road width, ownership) with zero BHK leakage; unit-tested (`11/11`) — *live DB currently holds 0 active commercial listings* |
| 4 | **Category-Specific Search & Filters** | 12 | **11.6** | Contextual Quick Links for Commercial, Industrial, Coworking & Land/Plots; category-aware search intro copy; BHK hidden on all non-residential categories; Lease URL navigation verified live in Playwright; Radix mobile filter drawer verified |
| 5 | **Commercial Details Experience** | 10 | **9.5** | Asset-aware hero pricing, `"Disclosed Commercial Lease Terms"` (hiding EMI on leased assets), semantic spec groups, washroom terminology, commercial/industrial regulatory advisories, and `CommercialDetailsSkeleton` |
| 6 | **Land Discovery Quality** | 8 | **7.9** | Bespoke `/categories/land-plots` hub (`7` land classifications), embedded verified `LandAreaQuickConverter`, land-calibrated budgets, CLU/NA conversion advisory, `BreadcrumbList` + `ItemList` JSON-LD |
| 7 | **Plot Details Experience** | 10 | **9.5** | Plot-specific spec groups, truthful `PlotDimensionsSummary` (only rendered when real `plot_dimensions` exist, with non-cadastral disclaimer), Acres readout on cards, agricultural CLU/NA advisory, `PlotDetailsSkeleton` |
| 8 | **Pricing & Area Accuracy** | 8 | **8.0** | Fixed commercial `LEASE` recurring tariff bug (`₹/sq.ft. / mo`, `/ month`), `"Price on Request"` zero-price handling, exact `EXTENDED_AREA_UNITS_CATALOG` constants (`43,560 sq.ft. = 1 Acre = 4,840 sq.yd.`), state-explicit regional unit notes (never universal Bigha) |
| 9 | **Mobile Experience** | 10 | **9.7** | `30/30` zero-overflow viewports (`1920px` down to `320px`), single primary CTA above the fold after Pass 2 refinement, accessible `Escape`-dismissible mobile filter drawer, responsive `2`-col subtype grids |
| 10 | **Enquiry Experience** | 5 | **4.8** | Preserved Phase 19 enquiry, visit scheduling, contact reveal authorization, representative lead routing, and public read-only lock mode across all asset classes |
| 11 | **Accessibility** | 3 | **2.9** | `30/30` WCAG 2.2 AA contrast pairs, labeled inputs/selects, single `<h1>` per route, `aria-labelledby` sections, Radix dialog focus trap & `Escape` dismiss |
| 12 | **Performance** | 2 | **1.9** | Zero new npm dependencies; `66–114 ms` TTFB, `112–260 ms` FCP on local production build; `/categories` `9.19 kB` route JS, `/categories/[categorySlug]` `9.15 kB` route JS |
| 13 | **Functional Preservation** | 2 | **2.0** | Zero schema/API/RBAC breaks; `/properties?category=residential` and `822/823` runnable tests pass cleanly (only pre-existing date-window failure in untouched `tests/broker-agency.test.ts:884`) |
| | **TOTAL SCORE** | **100** | **96.7 / 100** | **EXCEEDS TARGET (`≥ 90/100`) — ZERO ACCEPTANCE BLOCKERS** |

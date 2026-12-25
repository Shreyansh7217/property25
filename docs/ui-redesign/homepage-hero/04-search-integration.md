# Property25 — Phase 07 Search Integration & URL Contract Mapping

## 1. Supported Transaction Categories & Contextual Filter Matrix

Driven centrally from `SEARCH_INTENT_TABS` (`src/lib/constants/marketplace.ts`) — zero unsupported categories invented:

| Tab Intent | Route Destination | Serialized Purpose & Category | Budget Brackets | Contextual Filters Displayed |
|---|---|---|---|---|
| **Buy** (`buy`) | `/properties` | `purpose=buy&category=residential` | Buy (`₹25 Lakh` – `₹10 Crore`) | BHK (`1–5+ BHK`), Possession Status (`Ready to Move`, `Under Construction`, `New Launch`), Residential Property Types |
| **Rent** (`rent`) | `/properties` | `purpose=rent&category=residential` | Monthly Rent (`₹/month`) | BHK (`1–5+ BHK`), Rental Residential Types (sale-only `Status` & `Plots` automatically hidden) |
| **New Projects** (`projects`) | `/search` | `intent=projects` (`buildSearchQueryString`) | Buy (`₹25 Lakh` – `₹10 Crore`) | BHK, Possession Status, Residential Project Types |
| **Commercial** (`commercial`) | `/properties` | `purpose=lease&category=commercial` | Buy/Commercial brackets | Commercial Types (`Office`, `Retail Shop`, `Warehouse`, `Coworking`; residential BHK hidden) |
| **PG / Co-living** (`pg`) | `/properties` | `purpose=rent&category=pg-coliving` | Monthly Rent | Sharing Preference (`Private`, `Twin`, `Triple+`; BHK hidden) |
| **Plots / Land** (`plots`) | `/properties` | `purpose=buy&category=land-plots` | Buy brackets | Land & Plot Types (BHK hidden) |

## 2. Location Synchronization & Canonical Slugs
- **Header -> Homepage Hero Sync:** Selecting a city in the Phase 06 `CitySelector` updates `/?city=<City>`. `HomePage` (`src/app/(public)/page.tsx`) resolves `defaultCity` and passes it to `HeroSection` -> `HomeSearchExperience` -> `HeroSearch`, syncing both the City Select control, the `Advanced Filters` link, and all 6 `Explore` discovery shortcuts cleanly via `hrefForCity`.
- **Pan-India Autocomplete (`/api/locations/suggest`):** Preserves homonym-safe `selectedCitySlug`, `selectedRegionSlug`, `selectedState`, `selectedDistrict`, and `localityQuery` parameters. Debounced at `170ms` with `AbortController` to prevent stale results or request storms.
- **Validation:** `propertySearchFilterSchema.safeParse(...)` prevents inverted budget ranges (`minBudget > maxBudget`) with an inline `role="alert"` message (*"Maximum budget must be greater than or equal to minimum budget."*) while allowing valid broad searches with an empty location field.

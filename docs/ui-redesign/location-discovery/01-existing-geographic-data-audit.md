# 01 — Existing Geographic Data Audit (Prompt 20)

## Live Database Inventory Audited (Zero Fabrication)
Inspected the live Property25 database directly prior to implementation (`City`, `State`, `District`, `LocationAlias`, `SearchRegion`, `Locality`, `Property`, `Project`):

| Geographic Entity | Verified Active Record Count | Notes & Provenance |
|---|---:|---|
| **States & Union Territories** | **36** (`28 States` + `8 Union Territories`) | Authoritative Indian administrative hierarchy with LGD codes, state codes (`UP`, `MH`, `KA`, `DL`, etc.), and active district/city rollups. |
| **Districts** | **790** | Active parent districts mapped cleanly to States & UTs (`Uttar Pradesh: 75`, `Madhya Pradesh: 55`, `Rajasthan: 41`, `Bihar: 38`, `Tamil Nadu: 38`, `Maharashtra: 36`, etc.). |
| **Cities & Towns** | **5,055** | Full Pan-India LGD urban settlement catalog (`Uttar Pradesh: 771`, `Tamil Nadu: 650`, `Maharashtra: 422`, `Madhya Pradesh: 413`, `Karnataka: 331`, `Rajasthan: 309`, `Bihar: 264`, etc.). |
| **Popular / Featured Cities** | **36** | Flagged `isPopular: true`; 13 metro cities have verified local architectural photographs in `public/images/cities/`. |
| **Location Aliases** | **72** | Verified official & historical aliases (`Gurgaon` → `Gurugram`, `Bangalore` → `Bengaluru`, `Bombay` → `Mumbai`, `Allahabad` → `Prayagraj`, `Simla` → `Shimla`, `Sri Vijaya Puram` → `Port Blair`, etc.). |
| **Metropolitan Search Regions** | **0** (live DB) | Seeded fallback defines `Delhi NCR`; UI renders region strip conditionally only when active region records exist. |
| **Localities** | **4** | `DLF Phase 4` (`/cities/gurugram/dlf-phase-4-gurugram`, PIN `122009`), `Sector 150` (`/cities/noida/sector-150-noida`, PIN `201310`), `Vi lines` (`/cities/changlang/vi-lines-changlang`, PIN `792120`), `saket` (`/cities/north-delhi-municipal-corporation/saket-north-delhi-municipal-corporation`, PIN `110006`). |
| **Active Published Properties** | **5** | `Bangalore` (2: Whitefield, Panathur), `Gurgaon` (1: Sector 42), `Noida` (1: Sector 43), `Mumbai` (1: Worli). |
| **Published Projects** | **0** (live DB) | Project sections remain strictly conditional (`projects.length > 0`). |

## Duplicate City Names Verified in Live Dataset
Multiple authentic Indian settlements share identical display names across states and districts — e.g.:
- `Aurangabad`: `aurangabad-br` (Bihar), `aurangabad-chhatrapati-sambhajinagar-mh` (Maharashtra), `aurangabad-bulandshahr-up` (Uttar Pradesh)
- `Akbarpur`: `akbarpur-ambedkar-nagar-up` (Ambedkar Nagar District, UP), `akbarpur-kanpur-dehat-up` (Kanpur Dehat District, UP)
- `Banda`: `banda-sagar-mp`, `banda-up`, `banda-shahjahanpur-up`
- `Balrampur`: `balrampur-katihar-br`, `balrampur-balrampur-ramanujganj-cg`, `balrampur-up`

All distinct slugs and `districtName` + `stateName` disambiguation labels are strictly preserved and displayed in both `CitySearch` and `StateDirectory`.

## Critical Geographic Accuracy Bug Caught & Fixed
Live audit revealed that active properties in `Bangalore` (2) and `Gurgaon` (1) did not appear on `/cities/bengaluru`, `/cities/gurugram`, `/search?city=Bengaluru`, or `/cities` featured counts because city matching queried exact canonical names without verified aliases. Added symmetric `getVerifiedCityAliasVariants()` in `src/lib/locations/normalization.ts` and wired it across `src/modules/properties/service.ts`, `src/modules/search/query-compiler.ts`, `src/modules/discovery/service.ts`, and `src/modules/locality/service.ts` without modifying schemas or API contracts.

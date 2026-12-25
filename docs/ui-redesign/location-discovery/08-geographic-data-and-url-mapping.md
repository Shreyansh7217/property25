# 08 — Geographic Data Normalization & URL Mapping

## Canonical Alias Expansion (`src/lib/locations/normalization.ts`)
Added `getVerifiedCityAliasVariants(cityName, extraAliases?)` mapping strictly identical Indian cities symmetrically without ever merging distinct locations:
- `Bengaluru` ↔ `Bangalore`
- `Gurugram` ↔ `Gurgaon`
- `Mumbai` ↔ `Bombay` / `Greater Mumbai` / `Brihanmumbai`
- `Delhi` ↔ `New Delhi`
- `Chennai` ↔ `Madras`, `Kolkata` ↔ `Calcutta`, `Prayagraj` ↔ `Allahabad`, `Vadodara` ↔ `Baroda`, `Kochi` ↔ `Cochin`, `Thiruvananthapuram` ↔ `Trivandrum`, `Mysuru` ↔ `Mysore`, `Puducherry` ↔ `Pondicherry`, `Shimla` ↔ `Simla`, `Visakhapatnam` ↔ `Vizag`, `Varanasi` ↔ `Benares`/`Banaras`, `Chhatrapati Sambhajinagar` ↔ `Aurangabad`, `Port Blair` ↔ `Sri Vijaya Puram`, `Greater Noida` ↔ `Gr Noida`.

Wired symmetrically across:
1. `src/modules/properties/service.ts` (`searchActiveProperties`)
2. `src/modules/search/query-compiler.ts` (`compilePropertySearchWhere`)
3. `src/modules/discovery/service.ts` (`getExploreCitiesData` & `getCityLandingData`)
4. `src/modules/locality/service.ts` (`getLocalityIntelligenceBySlugs`)

## Canonical URL Mapping Rules (Zero Breaking Changes)
| Entity | Canonical Route | Query / Search Target |
|---|---|---|
| Location Directory | `/cities` | `/search` |
| City Landing Page | `/cities/[citySlug]` (e.g., `/cities/bengaluru`, `/cities/akbarpur-ambedkar-nagar-up`) | `/search?intent=buy&city=<CityName>` |
| City Category Shortcut | — | `/search?intent=<intent>&city=<CityName>&propertyType=<TYPE>` |
| Locality Landing Page | `/cities/[citySlug]/[localitySlug]` (e.g., `/cities/noida/sector-150-noida`) | `/search?intent=buy&city=<CityName>&locality=<LocalityName>` |
| Locality Comparison | `/localities/compare?a=<citySlug>/<locA>&b=<citySlug>/<locB>` | Preserved |
| Search Region | `/properties?region=[regionSlug]` | Preserved |

## Duplicate Name Isolation Guarantee
Every homonym settlement carries a unique canonical slug containing district/state tokens (e.g., `akbarpur-ambedkar-nagar-up` vs `akbarpur-kanpur-dehat-up`; `aurangabad-br` vs `aurangabad-chhatrapati-sambhajinagar-mh` vs `aurangabad-bulandshahr-up`). Display names are never used as unique keys in React lists, directory grids, or database lookups.

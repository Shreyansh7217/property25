# Phase 03 — Homepage hero and search

26 December 2026. Implemented and verified locally. **Not committed and not deployed.**

Companion files: [search verification matrix](PHASE_03_SEARCH_VERIFICATION_MATRIX.md) · [visual asset register](PHASE_03_VISUAL_ASSET_REGISTER.md) · [regression report](PHASE_03_REGRESSION_REPORT.md) · screenshots in [docs/ui-redesign/phase-03-hero/](docs/ui-redesign/phase-03-hero/)

## Design decisions

| Decision | Reason |
|---|---|
| The photograph is cut along the roof slope of the Property25 mark, with a maroon edge | Gives the hero a shape that belongs to this brand. The slope is identical at every width. |
| Headline "Your next address, with the details up front." | States what the product does. It makes no claim about listing volume or popularity. A heading set in the CMS still replaces it. |
| One navy search console with six tabs | Buy, Rent, New Projects, Commercial, PG / Co-living, and Plots / Land each show only the filters that exist for them. |
| Budget and area as a "from – to" pair | Replaces a single preset list. Either end can be left open, and an impossible range cannot be sent. |
| Suggestions labelled "Suggested", not "Popular" | There is no data that could support a popularity claim. |
| "Illustrative image, not a listing" on the photograph | The building shown is not for sale. |

## Market and component references

Conventions were compared, not copied. No interface, code, branding or artwork was taken.

- **Opened in a browser:** NoBroker.
- **Refused the automated browser or limited it, and was not retried:** 99acres, Housing, Magicbricks, Square Yards, Zillow, Redfin.
- **Not visited:** Rightmove, CommonFloor, Sotheby's International Realty, The Modern House.
- Components use the Radix primitives already in the project. No dependency was added.

## Implemented components

| Component | What it does |
|---|---|
| [hero-section.tsx](src/components/home/hero-section.tsx) | Layout, CMS copy, separate phone and desktop photographs; only the matching one is preloaded |
| [hero-search.tsx](src/components/search/hero-search.tsx) | Tabs, fields, applied-filter chips, submit |
| [hero-search-filters.tsx](src/components/search/hero-search-filters.tsx) | "More filters": a panel on desktop, a drawer on phones |
| [range-selector.tsx](src/components/search/range-selector.tsx) | Budget and area ranges. Replaces `budget-selector.tsx` |
| [location-autocomplete.tsx](src/components/search/location-autocomplete.tsx) | Cities, regions, localities, projects, builders and property references, with keyboard control |
| [hero-search-model.ts](src/lib/search/hero-search-model.ts) | The single definition of which filter belongs to which category, and how it becomes a results URL |
| [early-access-prompt.tsx](src/components/auth/early-access-prompt.tsx) | Keeps the ₹25 offer from opening by itself on buyer pages |

## Search defects fixed on the way

These filters were accepted before but gave wrong results. "Before" was measured on the previous build with the same fixture data.

| Search | Correct | Before | Now |
|---|---:|---:|---:|
| PG, private room / triple sharing | 3 / 2 | 12 / 12 | 3 / 2 |
| PG, twin sharing / co-living suite | 3 / 2 | 12 / 12 | 3 / 2 |
| PG, women / unisex | 2 / 2 | 0 / 0 | 2 / 2 |
| New projects in Karnataka | 1 | 10 | 1 |
| A project name typed under Buy | 1 | 0 | 1 |

The causes were in the query layer: [pg-filters.ts](src/modules/search/pg-filters.ts), [query-compiler.ts](src/modules/search/query-compiler.ts), [mongoose-adapter.ts](src/lib/db/mongoose-adapter.ts) (filters inside JSON fields) and [pan-india-queries.ts](src/modules/locations/pan-india-queries.ts). No schema or stored data was changed.

## Behaviour changes

- The early-access offer opens by itself only on `/post-property`, `/broker/onboarding` and `/pricing`. Elsewhere it opens when asked for (button or `?register=1`).
- The last search is restored when someone returns to the homepage.
- `/api/locations/suggest` accepts `include=directory`. Requests without it are answered as before.

## Remaining limitations

- **Landmarks** cannot be searched: there is no landmark data.
- **Societies** appear only when `ENABLE_SOCIETY_ENGINE` is on. It is off by default.
- **PG meals, AC and Wi-Fi, and plot road width** are not offered, because the posting form does not store the fields the results page reads.
- **PG dormitories of four beds or more** have no value in the results URL.
- **Projects** cannot be filtered by district or metro region.
- **Commercial Rent and Lease** are separate purposes in the data, so each shows only its own listings.
- **"Delhi NCR"** is not in the live location directory.

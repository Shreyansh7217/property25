# Phase 06 — Search interface report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.** Screenshots: [before and after](docs/ui-redesign/phase-06-07-search-map/).

## Faults fixed

| Before | Now |
|---|---|
| `/properties` was titled "Buy Residential in India" while listing all 138 properties of every kind | Title and heading say what is listed |
| `?city=nowhereville` showed all 138 | 0 results, with a message |
| `?city=a` crashed the page | handled |
| Every `/properties` page was `noindex` | main, city, purpose and type pages can be indexed |
| Changing sort quickly could show the older reply | the latest choice wins |
| Phones had no summary of the active filters | chips, count and one "Filters" sheet |

## Interface

Filters sit in a side panel on wide screens and a sheet on phones, where the button shows the number of results before applying. Active filters are removable chips. When nothing matches, the page offers the single filter whose removal brings back the most results.

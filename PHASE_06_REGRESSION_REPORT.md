# Phase 06 — Regression report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Check | Result on the final build |
|---|---|
| Hero searches against the database | 55 of 55 |
| Filter, sort, back/forward, bad links, map | 12 of 12 pass |
| Navigation links to results | 158 links (122 different) with a full site and 126 (95) with a nearly empty one: 0 failures |
| Unit tests | `tests/phase06-07-search-map.test.ts`, and the existing advanced-search suite |

`tests/advanced-search.test.ts` had one mock updated for the new way owners are read. Its assertions are the same.

The API contract of `/api/search/properties` did not change.

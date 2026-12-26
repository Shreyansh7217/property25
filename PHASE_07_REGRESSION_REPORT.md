# Phase 07 — Regression report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Check | Result on the final build |
|---|---|
| Search and map behaviour | 12 of 12 pass |
| Property, city and locality maps | loaded in the 15-width audit without errors |
| Unit tests | `tests/phase06-07-search-map.test.ts` |

Changed on purpose: area searches use locality centres. A search drawn tightly around one home no longer finds it, unless the locality's centre is inside.

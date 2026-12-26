# Phase 09 — Regression report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Check | Result on the final build |
|---|---|
| City selector and place links | 31 of 31 pass |
| Location API unchanged | existing location tests pass |
| Unit tests | `tests/phase08-10-detail-city-project.test.tsx`, `tests/pan-india-locations.test.tsx` |

Test change: the city selector's button is now named after the city it shows ("Mumbai: Change city"), so three tests look for that name.

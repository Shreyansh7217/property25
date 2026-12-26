# Phase 04 — Regression report (homepage)

26 December 2026. Committed (d51d9e7) and pushed by the project owner; not checked on the live site here.

| Check | Result on the final build |
|---|---|
| Homepage behaviour (FAQ, rails, filters, budget, offer dialog, headings, focus rings, overflow) | 19 of 19 pass |
| Homepage links | 158 links (122 different) with a full site and 126 (95) with a nearly empty one: 0 failures |
| Console errors | 0 |

## Tests changed

`tests/phase04-homepage.test.tsx` now expects five remembered listings instead of four, because Phase 08 lengthened the "recently viewed" list. No assertion was removed.

## Behaviour that differs from before

- Saving a listing while signed out keeps it on the device (Phase 05). Before, it asked for sign-in.

# Phase 07 — Geographic data audit

26 December 2026.

| Data | Use | State |
|---|---|---|
| Local Government Directory file, 24 November 2026 | states, districts, cities and towns | checked by `tests/pan-india-locations.test.tsx`: 28 states and 8 union territories, 790 districts, over 5,050 cities and towns, no duplicate addresses |
| City and locality centres | markers and area searches | only where a position is stored; never guessed |
| Listing coordinates | private | not used by any public map or search |

## Limits

- Localities without a position are not drawn. The page says how many listings that affects.
- No locality boundaries are stored, so none are drawn. A marker is a centre, not an outline.
- Which live cities and localities have positions was not checked.

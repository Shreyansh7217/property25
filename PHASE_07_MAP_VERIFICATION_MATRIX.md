# Phase 07 — Map verification matrix

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Check | Result |
|---|---|
| Desktop: marker opens the locality's listings | pass |
| Phone: marker opens a sheet, Escape closes it | pass |
| Map respects filters | pass |
| Failure falls back to the list | pass |
| Search this area, then clear it | pass |
| No overflow at 15 widths | pass |
| Map loads only when reached on property pages | pass |

Known limit: at low zoom two cluster markers can overlap, so part of one is hard to press. Zooming in separates them, and the list holds the same homes.

Not tested: a licensed tile provider, heavy marker counts from live data, real phones.

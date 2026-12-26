# Phase 05 — Responsive report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

Pages with cards (home, results, map, city, locality, project, saved, compare) were loaded at 15 widths from 320 to 2560 px on the final build: **no sideways scrolling and no clipped buttons.**

| Width | Card layout |
|---|---|
| up to 767 px | results in one column; swipeable rails on the homepage |
| 768–1023 px | results in two columns, or list view |
| 1024 px and up | results in two columns beside the filters; other pages use up to four |

On phones the save message no longer covers the compare tray. Text spacing increased to the WCAG test values does not cut anything off.

Not tested: Hercules (its server does not start on this machine), Safari, Firefox, real phones, and the live site.

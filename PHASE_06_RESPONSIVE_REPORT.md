# Phase 06 — Responsive report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

`/properties`, `/search`, a filtered search and an empty search were loaded at 320, 360, 375, 390, 414, 430, 480, 640, 768, 820, 1024, 1280, 1440, 1920 and 2560 px: **no overflow.**

| Width | Layout |
|---|---|
| under 768 | search line, Filters and Sort buttons; each opens a sheet |
| 768–1023 | toolbar, filters in a sheet |
| 1024 and up | filter panel beside the results |

Sheets keep keyboard focus inside, close with Escape, and return focus to their button.

Not tested: Hercules (its server does not start on this machine), Safari, Firefox, real phones, and the live site.

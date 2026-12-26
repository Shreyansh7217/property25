# Phase 04 — Responsive report (homepage)

26 December 2026.

| Widths | Motion on | Motion reduced |
|---|---|---|
| 320, 375, 390 | no overflow, nothing clipped | same |
| 414, 768, 1024 | no overflow, nothing clipped | same |
| 1280, 1440, 1920 | no overflow, nothing clipped | same |

The Phase 15 audit repeated this at 15 widths (320–2560) and found one fault, fixed there: **between 420 and 460 px the header's Post Property button ran past the screen edge**. That includes 430 px, the width of large iPhones.

Browser: Chromium only. Phones were emulated.

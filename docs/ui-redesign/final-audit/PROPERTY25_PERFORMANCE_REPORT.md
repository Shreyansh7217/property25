# Property25 — Performance report

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

## Phone (simulated)

| Page | Lighthouse score | Largest content, ms | Main thread blocked, ms | Layout shift | Transfer, KB |
|---|---|---|---|---|---|
| `/` | 85 → **92** | 2,501 → 2,340 | 361 → 211 | 0 | 1,872 → 909 |
| `/properties` | 81 → **92** | 2,873 → 2,469 | 386 → 213 | 0.034 | 1,898 → 918 |
| `/property/fx-1` | 77 → **84** | 2,555 → 2,492 | 513 → 456 | 0 | 1,502 → 805 |
| `/projects` | 89 → **93** | 2,952 → 2,436 | – → 189 | 0 | 1,795 → 887 |
| `/cities` | 70 → **91** | 4,130 → 2,461 | 533 → 253 | 0 | 1,834 → 887 |
| `/guides` | 67 → **95** | 19,363 → 2,389 | 228 → 119 | 0 | 3,827 → 917 |

Left of the arrow: the build before the performance work. Right: the final build.

**Targets.** Largest content within 2,500 ms: met on all six pages. Layout shift within 0.1: met on all six. Response to taps (INP) within 200 ms: **not measured**. It needs real visitors.

## Desktop

| Page | Score | Largest content, ms | Blocked, ms | Layout shift |
|---|---|---|---|---|
| `/` | 100 | 184 | 8 | 0 |
| `/properties` | 100 | 459 | 31 | 0 |
| `/property/fx-1` | 100 | 459 | 44 | 0 |
| `/projects` | 100 | 284 | 0 | 0 |
| `/cities` | 100 | 306 | 0 | 0 |
| `/guides` | 100 | 152 | 0 | 0 |

## How it was measured

Lighthouse 12.8.2, headless Chromium, three runs per page, middle value shown. Phone profile: Lighthouse's standard mid-range phone, 4× slower processor, simulated slow 4G. Server and browser ran on the same laptop. Scores move by 2–5 points between identical runs.

The posting page and dashboards were not measured with Lighthouse.

## Server

Signed-in pages answer in 40–66 ms instead of 498–549 ms with 3,000 accounts and 5 ms of added database delay. Measured after the performance work and not repeated on the final build. Full table: [before and after](../../../PERFORMANCE_BEFORE_AFTER_MATRIX.md).

## Remaining bottlenecks

| Where | What |
|---|---|
| Browser | React start-up on the homepage, results and property pages is most of the blocked time |
| Server | public pages are built for each visitor because the header shows account state, so a CDN cannot keep them |
| Server | some collections are still read whole; this will slow down with thousands of listings |
| Server | first visit to a new server is slow, about 3.7 s locally |

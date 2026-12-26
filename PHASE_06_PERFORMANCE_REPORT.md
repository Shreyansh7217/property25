# Phase 06 — Performance report

26 December 2026.

| `/properties`, simulated phone | Before | After |
|---|---|---|
| Transfer | 1,898 KB | 918 KB |
| Largest content | 2,873 ms | 2,469 ms |
| Main thread blocked | 386 ms | 213 ms |
| Server, signed in | 498 ms | 56 ms |

The page does more in the browser than before (saved list, compare tray, filters without reload), which is why blocking time did not fall with page weight. Filter changes cancel the previous request. The map is downloaded only when opened.

Not measured: response to taps (INP) on real phones.

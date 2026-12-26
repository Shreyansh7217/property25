# Performance: before and after

26 December 2026. Lighthouse 12, median of 3 runs, simulated mid-range phone and slow 4G, production builds on one laptop with fixture data. "Before" is the build from before the performance work; "after" is the final Phase 16 build.

| Page | Score | LCP ms | Blocking ms | Transfer KB |
|---|---|---|---|---|
| mobile / | 85 → 92 | 2,501 → 2,340 | 361 → 211 | 1,872 → 909 |
| mobile /properties | 81 → 92 | 2,873 → 2,469 | 386 → 213 | 1,898 → 918 |
| mobile /property/fx-1 | 77 → 84 | 2,555 → 2,492 | 513 → 456 | 1,502 → 805 |
| mobile /projects | 89 → 93 | 2,952 → 2,436 | – → 189 | 1,795 → 887 |
| mobile /cities | 70 → 91 | 4,130 → 2,461 | 533 → 253 | 1,834 → 887 |
| mobile /guides | 67 → 95 | 19,363 → 2,389 | 228 → 119 | 3,827 → 917 |
| desktop / | 100 → 100 | 262 → 184 | – → 8 | – → 978 |
| desktop /properties | 100 → 100 | 412 → 459 | – → 31 | – → 928 |
| desktop /property/fx-1 | 100 → 100 | 420 → 459 | – → 44 | – → 835 |
| desktop /projects | 100 → 100 | 618 → 284 | – → 0 | – → 892 |
| desktop /cities | 100 → 100 | 634 → 306 | – → 0 | – → 921 |
| desktop /guides | 100 → 100 | 323 → 152 | – → 0 | – → 880 |

Scores on this machine move by 2–5 points between identical runs, so treat small differences as noise. The dependable gains are **page weight (about half)** and the slow pages (`/cities`, `/guides`).

## Server time

Median over repeated requests with 3,000 accounts, 5,000 cities and 5 ms added database delay. Measured after the performance work, not repeated for the final build.

| Request | Before | After | Database read before → after |
|---|---|---|---|
| Home, guest | 200 ms | 59 ms | 970 → 37 KB |
| Home, signed in | 504 ms | 66 ms | 4,265 → 60 KB |
| Search, guest | 41 ms | 24 ms | 980 → 32 KB |
| Search, signed in | 498 ms | 56 ms | 4,272 → 40 KB |
| Property, signed in | 549 ms | 40 ms | 8,625 → 50 KB |
| Cities | 33 ms | 23 ms | 974 → 33 KB |
| First page after 60 s idle | 430–488 ms | 59–85 ms | |

## Other

| | Before | After |
|---|---|---|
| Fonts per page | 529 KB | 176 KB |
| React hydration error #418 | 8 of 120 loads | 0 of 220 |

**Not improved:** cold start of a new server (about 3.7 s locally; 3.42 s once on the live site with the old code).

**Not measured:** interaction delay (INP) and real visitors' numbers. Both need live traffic.

# Phase 06 — Filter verification matrix

26 December 2026, final build, fixture database of 138 listings. Every row compares the page with an independent database count.

| Search | Expected | Shown |
|---|---|---|
| Buy, nothing else | 31 | 31 |
| Buy, Mumbai | 7 | 7 |
| Buy, 3 BHK | 10 | 10 |
| Buy, 5+ BHK | 6 | 6 |
| Buy, apartment + villa | 19 | 19 |
| Buy, ₹50 Lakh to ₹1 Crore | 16 | 16 |
| Buy, ready to move | 18 | 18 |
| Buy, semi-furnished | 3 | 3 |
| Buy, posted by broker | 5 | 5 |
| Buy, posted by builder | 3 | 3 |
| Buy, verified only | 2 | 2 |
| Buy, 1,500 to 2,000 sq ft | 1 | 1 |
| Buy, Mumbai 2 BHK semi verified under ₹1 Cr | 2 | 2 |
| Rent, 2 BHK furnished | 9 | 9 |
| Rent, up to ₹35,000 | 20 | 20 |
| Rent, builder floor Mumbai | 1 | 1 |
| Rent, posted by owner | 28 | 28 |
| New Projects | 10 | 10 |
| New Projects, Mumbai | 2 | 2 |
| New Projects, under construction | 3 | 3 |
| New Projects, 2 BHK | 1 | 1 |
| New Projects, from ₹1.5 Cr | 0 | 0 |
| New Projects, apartment | 1 | 1 |
| New Projects, Karnataka | 1 | 1 |
| Commercial lease | 21 | 21 |
| Commercial rent | 16 | 16 |
| Commercial buy | 14 | 14 |
| Commercial lease, office | 3 | 3 |
| Commercial lease, co-working | 5 | 5 |
| Commercial lease, warehouse | 2 | 2 |
| Commercial buy, shop or showroom | 4 | 4 |
| Commercial lease, over 1,000 sq ft, furnished | 1 | 1 |
| Commercial rent, up to ₹1 Lakh | 15 | 15 |
| Commercial buy, ready to move | 14 | 14 |
| PG, nothing else | 12 | 12 |
| PG, private room | 3 | 3 |
| PG, twin sharing | 3 | 3 |
| PG, triple sharing | 2 | 2 |
| PG, co-living suite | 2 | 2 |
| PG, women | 2 | 2 |
| PG, unisex | 2 | 2 |
| PG, men twin under ₹8,000 | 1 | 1 |
| PG, hostel | 2 | 2 |
| Plots, nothing else | 11 | 11 |
| Plots, 1,000 to 2,500 sq ft | 1 | 1 |
| Plots, residential Pune | 2 | 2 |
| Plots, agricultural over 1 acre | 1 | 1 |
| Locality from list: Worli | 7 | 7 |
| City from list: Hyderabad | 3 | 3 |
| Alias from list: Gurgaon | 4 | 4 |
| State from list: Maharashtra | 11 | 11 |
| City typed, Enter: mumbai | 7 | 7 |
| Alias typed, Enter: Bangalore | 4 | 4 |
| Project from list, Buy | 1 | 1 |
| No match: typed nonsense | 0 | 0 |

## Other behaviour

| Behaviour | Result |
|---|---|
| Desktop map: area opens listings with real cards | pass |
| Mobile map: marker sheet opens and Escape closes | pass |
| Map honours filters | pass |
| Map error falls back to the list | pass |
| Search this area narrows and clears | pass |
| Sort price low first across pages, no repeats | pass |
| Filter, back and forward keep state | pass |
| Bad URLs do not crash | pass |
| Unknown city is not widened | pass |
| Every /search intent opens | pass |
| Mobile filter sheet applies | pass |
| Guest saves on device and tray does not cover toast | pass |

Not covered: filter combinations on the live database.

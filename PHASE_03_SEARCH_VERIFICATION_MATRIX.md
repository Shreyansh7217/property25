# Phase 03 — Search verification matrix

26 December 2026. Each hero search was run in Chromium against a fixture database. "Expected" is an independent database count; "shown" is the number on the results page. Repeated on the final Phase 16 build.

**55 of 55 match.**

| Search | Opens | Expected | Shown |
|---|---|---|---|
| Buy, nothing else | `/properties?purpose=buy&category=residential` | 31 | 31 |
| Buy, Mumbai | `/properties?purpose=buy&category=residential&city=Mumbai` | 7 | 7 |
| Buy, 3 BHK | `/properties?purpose=buy&category=residential&bhk=3` | 10 | 10 |
| Buy, 5+ BHK | `/properties?purpose=buy&category=residential&bhk=5` | 6 | 6 |
| Buy, apartment + villa | `/properties?purpose=buy&category=residential&types=apartment,villa` | 19 | 19 |
| Buy, ₹50 Lakh to ₹1 Crore | `/properties?purpose=buy&category=residential&minPrice=5000000&maxPrice=10000000` | 16 | 16 |
| Buy, ready to move | `/properties?purpose=buy&category=residential&possession=ready_to_move` | 18 | 18 |
| Buy, semi-furnished | `/properties?purpose=buy&category=residential&furnishing=semi_furnished` | 3 | 3 |
| Buy, posted by broker | `/properties?purpose=buy&category=residential&postedBy=broker` | 5 | 5 |
| Buy, posted by builder | `/properties?purpose=buy&category=residential&postedBy=builder` | 3 | 3 |
| Buy, verified only | `/properties?purpose=buy&category=residential&verifiedOnly=true` | 2 | 2 |
| Buy, 1,500 to 2,000 sq ft | `/properties?purpose=buy&category=residential&minArea=1500&maxArea=2000` | 1 | 1 |
| Buy, Mumbai 2 BHK semi verified under ₹1 Cr | `/properties?purpose=buy&category=residential&city=Mumbai&maxPrice=10000000&bhk=2&furnishing=semi_furnished&verifiedOnly=true` | 2 | 2 |
| Rent, 2 BHK furnished | `/properties?purpose=rent&category=residential&bhk=2&furnishing=fully_furnished` | 9 | 9 |
| Rent, up to ₹35,000 | `/properties?purpose=rent&category=residential&maxPrice=35000` | 20 | 20 |
| Rent, builder floor Mumbai | `/properties?purpose=rent&category=residential&type=builder-floor&city=Mumbai` | 1 | 1 |
| Rent, posted by owner | `/properties?purpose=rent&category=residential&postedBy=owner` | 28 | 28 |
| New Projects | `/search?intent=projects` | 10 | 10 |
| New Projects, Mumbai | `/search?intent=projects&city=Mumbai` | 2 | 2 |
| New Projects, under construction | `/search?intent=projects&status=UNDER_CONSTRUCTION` | 3 | 3 |
| New Projects, 2 BHK | `/search?intent=projects&bhk=2` | 1 | 1 |
| New Projects, from ₹1.5 Cr | `/search?intent=projects&minPrice=15000000` | 0 | 0 |
| New Projects, apartment | `/search?intent=projects&propertyType=APARTMENT` | 1 | 1 |
| New Projects, Karnataka | `/search?intent=projects&state=Karnataka` | 1 | 1 |
| Commercial lease | `/properties?purpose=lease&category=commercial` | 21 | 21 |
| Commercial rent | `/properties?purpose=rent&category=commercial` | 16 | 16 |
| Commercial buy | `/properties?purpose=buy&category=commercial` | 14 | 14 |
| Commercial lease, office | `/properties?purpose=lease&category=commercial&type=office-space` | 3 | 3 |
| Commercial lease, co-working | `/properties?purpose=lease&category=commercial&types=dedicated-desk,hot-desk,managed-office,private-cabin,shared-office` | 5 | 5 |
| Commercial lease, warehouse | `/properties?purpose=lease&category=commercial&types=logistics-facility,warehouse` | 2 | 2 |
| Commercial buy, shop or showroom | `/properties?purpose=buy&category=commercial&types=commercial-shop,retail-space,showroom` | 4 | 4 |
| Commercial lease, over 1,000 sq ft, furnished | `/properties?purpose=lease&category=commercial&minArea=1000&furnishing=fully_furnished` | 1 | 1 |
| Commercial rent, up to ₹1 Lakh | `/properties?purpose=rent&category=commercial&maxPrice=100000` | 15 | 15 |
| Commercial buy, ready to move | `/properties?purpose=buy&category=commercial&possession=ready_to_move` | 14 | 14 |
| PG, nothing else | `/properties?purpose=rent&category=pg-coliving` | 12 | 12 |
| PG, private room | `/properties?purpose=rent&category=pg-coliving&pgSharing=private_room` | 3 | 3 |
| PG, twin sharing | `/properties?purpose=rent&category=pg-coliving&pgSharing=twin_sharing` | 3 | 3 |
| PG, triple sharing | `/properties?purpose=rent&category=pg-coliving&pgSharing=triple_sharing` | 2 | 2 |
| PG, co-living suite | `/properties?purpose=rent&category=pg-coliving&pgSharing=coliving_suite` | 2 | 2 |
| PG, women | `/properties?purpose=rent&category=pg-coliving&pgGender=girls` | 2 | 2 |
| PG, unisex | `/properties?purpose=rent&category=pg-coliving&pgGender=coed` | 2 | 2 |
| PG, men twin under ₹8,000 | `/properties?purpose=rent&category=pg-coliving&maxPrice=8000&pgGender=boys&pgSharing=twin_sharing` | 1 | 1 |
| PG, hostel | `/properties?purpose=rent&category=pg-coliving&type=hostel` | 2 | 2 |
| Plots, nothing else | `/properties?purpose=buy&category=land-plots` | 11 | 11 |
| Plots, 1,000 to 2,500 sq ft | `/properties?purpose=buy&category=land-plots&areaMetric=plot&minArea=1000&maxArea=2500` | 1 | 1 |
| Plots, residential Pune | `/properties?purpose=buy&category=land-plots&type=residential-plot&city=Pune` | 2 | 2 |
| Plots, agricultural over 1 acre | `/properties?purpose=buy&category=land-plots&types=agricultural-land,farm-land&areaMetric=plot&minArea=43560` | 1 | 1 |
| Locality from list: Worli | `/properties?purpose=buy&category=residential&city=Mumbai&localities=Worli` | 7 | 7 |
| City from list: Hyderabad | `/properties?purpose=buy&category=residential&city=hyderabad` | 3 | 3 |
| Alias from list: Gurgaon | `/properties?purpose=buy&category=residential&city=gurugram` | 4 | 4 |
| State from list: Maharashtra | `/properties?purpose=buy&category=residential&state=Maharashtra` | 11 | 11 |
| City typed, Enter: mumbai | `/properties?purpose=buy&category=residential&city=mumbai` | 7 | 7 |
| Alias typed, Enter: Bangalore | `/properties?purpose=buy&category=residential&city=bengaluru` | 4 | 4 |
| Project from list, Buy | `/properties?purpose=buy&category=residential&city=Noida&localities=Fixture+Project+1+Noida` | 1 | 1 |
| No match: typed nonsense | `/properties?purpose=buy&category=residential&localities=zzqqxx` | 0 | 0 |

Not covered: the live database, and any end-to-end tool other than Playwright (the project's Hercules server does not start, see [regression report](PHASE_03_REGRESSION_REPORT.md)).

# Phase 02 — Route verification matrix

Checked 26 December 2026 on a local production build of the final code, against a disposable MongoDB fixture database (120 listings, 10 projects, 7 cities). This is not live data.

**How to read the result columns.** For result pages: *listings shown by the page / listings the database says match the link's filters*. The expected figure is computed separately from the app's query code. For other pages: the HTTP status. “With city” is the same link with Noida selected in the header; links that already name a city, or lead outside `/search`, `/properties` and `/projects`, do not change.

**Totals:** 157 distinct URLs loaded, 0 failures. 128 had a result count compared; 14 of those are zero-match cases, which prove the empty state but not that the filter returns the right rows.


## Buy

| Group | Menu item | Destination | No city | With city (Noida) |
|---|---|---|---|---|
| Top link | Buy | `/search?intent=buy` | 27 / 27 | 4 / 4 |
| Property type | Apartments & Flats | `/search?intent=buy&propertyType=APARTMENT` | 11 / 11 | 2 / 2 |
| Property type | Independent Houses | `/search?intent=buy&propertyType=INDEPENDENT_HOUSE` | 4 / 4 | 1 / 1 |
| Property type | Independent Villas | `/search?intent=buy&propertyType=VILLA` | 4 / 4 | 0 / 0 (empty state) |
| Property type | Builder Floors | `/search?intent=buy&propertyType=BUILDER_FLOOR` | 4 / 4 | 1 / 1 |
| Property type | Penthouses | `/search?intent=buy&propertyType=PENTHOUSE` | 4 / 4 | 0 / 0 (empty state) |
| Property type | Residential Plots | `/search?intent=plots&propertyType=RESIDENTIAL_PLOT` | 1 / 1 | 1 / 1 |
| Property type | Plots / Land | `/search?intent=plots` | 7 / 7 | 2 / 2 |
| Configuration | 1 BHK | `/search?intent=buy&bhk=1` | 4 / 4 | 1 / 1 |
| Configuration | 2 BHK | `/search?intent=buy&bhk=2` | 4 / 4 | 1 / 1 |
| Configuration | 3 BHK | `/search?intent=buy&bhk=3` | 10 / 10 | 2 / 2 |
| Configuration | 4 BHK | `/search?intent=buy&bhk=4` | 3 / 3 | 0 / 0 (empty state) |
| Configuration | 5+ BHK | `/search?intent=buy&bhk=5,6,7,8,9,10` | 6 / 6 | 0 / 0 (empty state) |
| Budget | Under ₹50 Lakh | `/search?intent=buy&maxPrice=5000000` | 5 / 5 | 1 / 1 |
| Budget | ₹50 Lakh – ₹1 Crore | `/search?intent=buy&minPrice=5000000&maxPrice=10000000` | 12 / 12 | 1 / 1 |
| Budget | ₹1 – ₹2 Crore | `/search?intent=buy&minPrice=10000000&maxPrice=20000000` | 5 / 5 | 1 / 1 |
| Budget | ₹2 Crore and above | `/search?intent=buy&minPrice=20000000` | 5 / 5 | 1 / 1 |
| Preference | Ready-to-Move Homes | `/search?intent=buy&status=READY_TO_MOVE` | 14 / 14 | 2 / 2 |
| Preference | Under-Construction Homes | `/search?intent=buy&status=UNDER_CONSTRUCTION` | 7 / 7 | 1 / 1 |
| Preference | New Launch Homes | `/search?intent=buy&status=NEW_LAUNCH` | 6 / 6 | 1 / 1 |
| Preference | Owner Properties | `/search?intent=buy&listedBy=OWNER` | 22 / 22 | 3 / 3 |
| Preference | All Properties for Sale | `/search?intent=buy` | 27 / 27 | 4 / 4 |
| Popular markets | Homes in Bengaluru | `/search?intent=buy&city=Bengaluru` | 4 / 4 | unchanged |
| Popular markets | Homes in Mumbai | `/search?intent=buy&city=Mumbai` | 4 / 4 | unchanged |
| Popular markets | Homes in Delhi | `/search?intent=buy&city=Delhi` | 4 / 4 | unchanged |
| Popular markets | Homes in Pune | `/search?intent=buy&city=Pune` | 4 / 4 | unchanged |
| Popular markets | Homes in Hyderabad | `/search?intent=buy&city=Hyderabad` | 3 / 3 | unchanged |
| Feature | Home Loan EMI Calculator | `/resources/emi-calculator` | 200 | unchanged |

## Rent

| Group | Menu item | Destination | No city | With city (Noida) |
|---|---|---|---|---|
| Top link | Rent | `/search?intent=rent` | 42 / 42 | 5 / 5 |
| Home type | Apartments for Rent | `/search?intent=rent&propertyType=APARTMENT` | 12 / 12 | 2 / 2 |
| Home type | Independent Houses | `/search?intent=rent&propertyType=INDEPENDENT_HOUSE` | 5 / 5 | 1 / 1 |
| Home type | Villas for Rent | `/search?intent=rent&propertyType=VILLA` | 5 / 5 | 0 / 0 (empty state) |
| Home type | Builder Floors | `/search?intent=rent&propertyType=BUILDER_FLOOR` | 5 / 5 | 1 / 1 |
| Home type | PG / Co-living | `/search?intent=pg` | 6 / 6 | 1 / 1 |
| Furnishing | Furnished Homes | `/properties?purpose=rent&category=residential&furnishing=FULLY_FURNISHED` | 14 / 14 | 2 / 2 |
| Furnishing | Semi-Furnished Homes | `/properties?purpose=rent&category=residential&furnishing=SEMI_FURNISHED` | 6 / 6 | 1 / 1 |
| Furnishing | Unfurnished Homes | `/properties?purpose=rent&category=residential&furnishing=UNFURNISHED` | 7 / 7 | 1 / 1 |
| Monthly rent | Under ₹10,000 | `/search?intent=rent&maxPrice=10000` | 4 / 4 | 1 / 1 |
| Monthly rent | ₹10,000 – ₹20,000 | `/search?intent=rent&minPrice=10000&maxPrice=20000` | 4 / 4 | 1 / 1 |
| Monthly rent | ₹20,000 – ₹35,000 | `/search?intent=rent&minPrice=20000&maxPrice=35000` | 11 / 11 | 1 / 1 |
| Monthly rent | ₹35,000 – ₹50,000 | `/search?intent=rent&minPrice=35000&maxPrice=50000` | 4 / 4 | 1 / 1 |
| Monthly rent | ₹50,000 and above | `/search?intent=rent&minPrice=50000` | 19 / 19 | 1 / 1 |
| More rentals | Owner Listings | `/search?intent=rent&listedBy=OWNER` | 42 / 42 | 5 / 5 |
| More rentals | Commercial Rentals | `/properties?purpose=rent&category=commercial` | 15 / 15 | 1 / 1 |
| More rentals | All Rentals | `/search?intent=rent` | 42 / 42 | 5 / 5 |
| Popular markets | Rentals in Bengaluru | `/search?intent=rent&city=Bengaluru` | 7 / 7 | unchanged |
| Popular markets | Rentals in Mumbai | `/search?intent=rent&city=Mumbai` | 6 / 6 | unchanged |
| Popular markets | Rentals in Delhi | `/search?intent=rent&city=Delhi` | 6 / 6 | unchanged |
| Popular markets | Rentals in Pune | `/search?intent=rent&city=Pune` | 8 / 8 | unchanged |
| Popular markets | Rentals in Hyderabad | `/search?intent=rent&city=Hyderabad` | 5 / 5 | unchanged |
| Feature | Rental Yield Calculator | `/resources/rental-yield-calculator` | 200 | unchanged |

## Commercial

| Group | Menu item | Destination | No city | With city (Noida) |
|---|---|---|---|---|
| Top link | Commercial | `/search?intent=commercial` | 38 / 38 | 7 / 7 |
| Commercial spaces | Office Spaces | `/properties?category=commercial&type=office-space` | 4 / 4 | 2 / 2 |
| Commercial spaces | Retail Shops | `/properties?category=commercial&types=commercial-shop,retail-space` | 6 / 6 | 0 / 0 (empty state) |
| Commercial spaces | Showrooms | `/properties?category=commercial&type=showroom` | 3 / 3 | 0 / 0 (empty state) |
| Commercial spaces | Commercial Buildings | `/properties?category=commercial&type=commercial-building` | 2 / 2 | 1 / 1 |
| Commercial spaces | Coworking Spaces | `/properties?category=coworking` | 11 / 11 | 1 / 1 |
| Industrial & land | Warehouses | `/properties?category=industrial&type=warehouse` | 3 / 3 | 0 / 0 (empty state) |
| Industrial & land | Industrial Properties | `/properties?category=industrial` | 16 / 16 | 2 / 2 |
| Industrial & land | Commercial Land | `/properties?category=land-plots&type=commercial-land` | 2 / 2 | 0 / 0 (empty state) |
| By transaction | Buy Commercial Property | `/properties?purpose=buy&category=commercial` | 13 / 13 | 4 / 4 |
| By transaction | Rent Commercial Property | `/properties?purpose=rent&category=commercial` | 15 / 15 | 1 / 1 |
| By transaction | Lease Commercial Property | `/properties?purpose=lease&category=commercial` | 20 / 20 | 3 / 3 |
| Popular markets | Commercial in Bengaluru | `/properties?category=commercial&city=Bengaluru` | 7 / 7 | unchanged |
| Popular markets | Commercial in Mumbai | `/properties?category=commercial&city=Mumbai` | 6 / 6 | unchanged |
| Popular markets | Commercial in Delhi | `/properties?category=commercial&city=Delhi` | 6 / 6 | unchanged |
| Popular markets | Commercial in Pune | `/properties?category=commercial&city=Pune` | 8 / 8 | unchanged |
| Popular markets | Commercial in Hyderabad | `/properties?category=commercial&city=Hyderabad` | 6 / 6 | unchanged |
| Footer | Browse all commercial property | `/properties?category=commercial` | 47 / 47 | 7 / 7 |
| Feature | Browse by City | `/cities` | 200 | unchanged |

## New Projects

| Group | Menu item | Destination | No city | With city (Noida) |
|---|---|---|---|---|
| Top link | New Projects | `/search?intent=projects` | 200, 10 project cards | 200, 1 project cards |
| Projects by stage | Explore All Projects | `/projects` | 10 / 10 | 1 / 1 |
| Projects by stage | New Launches | `/projects?status=NEW_LAUNCH` | 7 / 7 | 1 / 1 |
| Projects by stage | Under-Construction Projects | `/projects?status=UNDER_CONSTRUCTION` | 3 / 3 | 0 / 0 (empty state) |
| Projects by stage | Ready-to-Move Projects | `/projects?status=READY_TO_MOVE` | 0 / 0 (empty state) | 0 / 0 (empty state) |
| Discover developments | Verified Builders & Developers | `/developers` | 200 | unchanged |
| Discover developments | Residential Societies | `/societies` | 200 | unchanged |
| Discover developments | Cities & Localities | `/cities` | 200 | unchanged |
| Popular markets | Projects in Bengaluru | `/projects?city=Bengaluru` | 1 / 1 | unchanged |
| Popular markets | Projects in Mumbai | `/projects?city=Mumbai` | 2 / 2 | unchanged |
| Popular markets | Projects in Delhi | `/projects?city=Delhi` | 2 / 2 | unchanged |
| Popular markets | Projects in Pune | `/projects?city=Pune` | 2 / 2 | unchanged |
| Popular markets | Projects in Hyderabad | `/projects?city=Hyderabad` | 1 / 1 | unchanged |
| Feature | Price Trends & Insights | `/market-intelligence/trends` | hidden (module off) | unchanged |

## Explore

| Group | Menu item | Destination | No city | With city (Noida) |
|---|---|---|---|---|
| Discover | Property Services | `/#property-services` | 200 | unchanged |
| Discover | Localities in Noida | `/cities/noida` | 200 | unchanged |
| Discover | Explore Cities & Localities | `/cities` | 200 | unchanged |
| Discover | Property Categories | `/categories` | 200 | unchanged |
| Discover | Developer Directory | `/developers` | 200 | unchanged |
| Discover | Residential Societies | `/societies` | 200 | unchanged |
| Discover | Compare Properties | `/compare` | 200 | unchanged |
| Discover | Compare Localities | `/localities/compare` | 200 | unchanged |
| Property tools | Home Loan EMI & Prepayment | `/resources/emi-calculator` | 200 | unchanged |
| Property tools | Affordability Calculator | `/resources/affordability-calculator` | 200 | unchanged |
| Property tools | Land Area Converter | `/resources/area-converter` | 200 | unchanged |
| Property tools | Rental Yield Calculator | `/resources/rental-yield-calculator` | 200 | unchanged |
| Property tools | Buying Cost Calculator | `/resources/buying-cost-calculator` | 200 | unchanged |
| Property tools | Stamp Duty Estimator | `/resources/stamp-duty-calculator` | 200 | unchanged |
| Property tools | Property Calculators | `/resources` | 200 | unchanged |
| Knowledge | Real Estate Guides | `/guides` | 200 | unchanged |
| Knowledge | Market Blog & Articles | `/blog` | 200 | unchanged |
| Knowledge | Frequently Asked Questions | `/faq` | 200 | unchanged |
| Knowledge | Help Center | `/help` | 200 | unchanged |
| Knowledge | Contact Us | `/contact` | 200 | unchanged |
| Knowledge | About Property25 | `/about` | 200 | unchanged |
| Professionals | For Property Owners | `/for-owners` | 200 | unchanged |
| Professionals | For Brokers | `/for-brokers` | 200 | unchanged |
| Professionals | For Builders | `/for-builders` | 200 | unchanged |
| Professionals | Broker Onboarding | `/broker/onboarding` | 200 | unchanged |
| Professionals | Broker Sign In | `/broker/login` | 200 | unchanged |
| Professionals | Listing Plans & Pricing | `/pricing` | 200 | unchanged |
| Professionals | Home Loan Assistance | `/home-loans` | hidden (module off) | unchanged |

## Header, account and utility entry points

| Entry | Who | Destination | Result |
|---|---|---|---|
| Logo | everyone | `/` | 200 |
| Saved (heart) | guest | `/login?redirectTo=%2Fdashboard%2Fbuyer%2Fsaved-properties` | link checked in a component test and in the browser header |
| Saved (heart) | signed in | saved-properties dialog | count rose and fell on save and unsave from `/properties`, a property page and the home page |
| Post Property | everyone | `/post-property` | 200 (existing route, unchanged) |
| Sign In | guest | `/login` | 200 |
| Create Account | guest | `/register` | 200 |
| Register as Property Owner | guest | `/register?accountType=OWNER` | 200 |
| Register as Broker | guest | `/register?accountType=BROKER` | 200 |
| Broker Partner Sign In | guest | `/broker/login` | 200 |
| Browse properties, Help & Support | viewer (buyer) | `/properties`, `/contact` | 200 |
| Owner dashboard, My Profile, Saved Properties, Listing enquiries, Account Settings, Help & Support | owner | `/dashboard/owner`, `/dashboard/profile`, `/dashboard/buyer/saved-properties`, `/dashboard/owner/enquiries`, `/dashboard/settings`, `/dashboard/support` | all 200, no redirect |
| Broker dashboard, My Profile, Saved Properties, Leads, Account Settings, Help & Support | broker | `/dashboard/broker`, `/dashboard/profile`, `/dashboard/buyer/saved-properties`, `/dashboard/broker/leads`, `/dashboard/settings`, `/dashboard/support` | all 200, no redirect |

Not exercised: builder and admin accounts, launch mode and waitlist mode (component tests only), and Sign Out (existing behaviour, not changed).

# Property25 — Feature verification matrix

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

**Verified** = seen working in Chromium. Some long runs used a build from the same evening, just before the last small fixes; see [method](PROPERTY25_FINAL_AUDIT_REPORT.md#method-and-limits). **Rules only** = covered by automated tests, not by a person's path in the browser. **Not verified** = not run.

| Feature | State | Evidence |
|---|---|---|
| Home sections, rails, offer dialog, questions | Verified | 19 of 19 pass |
| Search suggestions, tabs, phone sheets | Verified | 26 of 26 pass |
| Search results equal the database | Verified | 55 of 55 searches |
| Filters, sorting, back button, map, bad links | Verified | 12 of 12 pass |
| City choice in the header | Verified | 31 of 31 pass |
| Homepage links and counts | Verified | 158 links (122 different) with a full site and 126 (95) with a nearly empty one: 0 failures |
| Save, compare, recently viewed, saved search | Verified | 8 of 8 pass |
| Enquiry, callback, visit; who receives it; who cannot | Verified | 18 of 18 pass |
| Offline, slow, expired session, repeated clicks, missing photos | Verified | 13 of 13 pass |
| Posting form up to saving a draft | Verified | browser run as owner, 4 widths |
| Owner, broker, builder, admin and buyer pages open | Verified | 234 loads (39 addresses × 6 widths), no sideways overflow, no error pages |
| Sign-in | Verified | used by every signed-in check |
| Registration, password reset, OTP | Rules only | unit and database tests |
| Listing payment, refund, renewal, webhook | Rules only | 101 tests with a simulated gateway |
| Razorpay window, real photo storage, real email, WhatsApp | **Not verified** | no test keys or accounts |
| Admin approval of a listing in the browser | Rules only | unit and database tests |
| Existing Playwright specs in `e2e/` | **Out of date** | desktop: 10 pass, 13 fail, 18 skipped. All 13 also fail on the older build: they expect the earlier brand, the locked launch mode and sample listings |

## Public pages

Each loaded at 15 widths from 320 to 2560 px.

| Page | Status | Loads | Sideways overflow | Broken pictures |
|---|---|---|---|---|
| `/` | 200 | 15 | none | 0 |
| `/properties` | 200 | 15 | none | 0 |
| `/search?view=map` | 200 | 15 | none | 0 |
| `/properties?purpose=rent&city=noida` | 200 | 15 | none | 0 |
| `/properties?city=noida&bhk=9` | 200 | 15 | none | 0 |
| `/property/fx-1` | 200 | 15 | none | 0 |
| `/cities` | 200 | 15 | none | 0 |
| `/cities/mumbai` | 200 | 15 | none | 0 |
| `/cities/mumbai/worli` | 200 | 15 | none | 0 |
| `/projects` | 200 | 15 | none | 0 |
| `/projects/fx-project-1` | 200 | 15 | none | 0 |
| `/developers` | 200 | 15 | none | 0 |
| `/developers/fixture-developers` | 200 | 15 | none | 0 |
| `/compare` | 200 | 15 | none | 0 |
| `/saved` | 200 | 15 | none | 0 |
| `/post-property` | 200 | 15 | none | 0 |
| `/pricing` | 200 | 15 | none | 0 |
| `/for-owners` | 200 | 15 | none | 0 |
| `/for-brokers` | 200 | 15 | none | 0 |
| `/for-builders` | 200 | 15 | none | 0 |
| `/guides` | 200 | 15 | none | 0 |
| `/blog` | 200 | 15 | none | 0 |
| `/faq` | 200 | 15 | none | 0 |
| `/contact` | 200 | 15 | none | 0 |
| `/about` | 200 | 15 | none | 0 |
| `/how-it-works` | 200 | 15 | none | 0 |
| `/resources` | 200 | 15 | none | 0 |
| `/tools` | 200 | 15 | none | 0 |
| `/home-loans` | 404 (switched off, or no such page; expected) | 15 | none | 0 |
| `/market-intelligence` | 404 (switched off, or no such page; expected) | 15 | none | 0 |
| `/categories` | 200 | 15 | none | 0 |
| `/localities` | 404 (switched off, or no such page; expected) | 15 | none | 0 |
| `/societies` | 200 | 15 | none | 0 |
| `/agency` | 404 (switched off, or no such page; expected) | 15 | none | 0 |
| `/login` | 200 | 15 | none | 0 |
| `/register` | 200 | 15 | none | 0 |
| `/forgot-password` | 200 | 15 | none | 0 |
| `/support` | 200 | 15 | none | 0 |
| `/report-listing` | 200 | 15 | none | 0 |
| `/privacy` | 200 | 15 | none | 0 |
| `/terms` | 200 | 15 | none | 0 |
| `/careers` | 200 | 15 | none | 0 |
| `/help` | 200 | 15 | none | 0 |
| `/nope-404` | 404 (switched off, or no such page; expected) | 15 | none | 0 |

Signed-in pages (39 addresses at 6 widths): 234 loads (39 addresses × 6 widths), no sideways overflow, no error pages.

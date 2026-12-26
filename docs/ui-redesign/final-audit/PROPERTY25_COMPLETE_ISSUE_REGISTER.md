# Property25 — Issue register

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

Findings of Phases 05–16 and what is still open from earlier. Phase 01 findings are in [its own register](../../../PHASE_01_ISSUE_REGISTER.md); performance causes are in [theirs](../../../PERFORMANCE_ROOT_CAUSE_REGISTER.md).

| Severity | Fixed | Open or not verified |
|---|---|---|
| P0 critical | 0 | 0 |
| P1 high | 15 | 4 |
| P2 medium | 16 | 5 |
| P3 low | 1 | 7 |

"Fixed" means fixed in the working tree and retested there. **The live site has the old behaviour until this is deployed.**

| ID | Where | Severity | Problem | Cause | Change | Evidence | Status |
|---|---|---|---|---|---|---|---|
| F-01 | Broker overview, properties, payments, checkout, support | P1 | After some server restarts all five pages say "Workspace section temporarily unavailable" until the next restart. *Repeat:* open one while the database is still connecting. | Mongoose remembers a failed first set-up of the payment models | Set-up can be retried ([service.ts](../../../src/modules/listing-payments/service.ts)) | `tests/listing-payments-cold-start.test.ts` fails on the old code and passes on the new | Fixed |
| F-02 | Compare data | P1 | Owner names and exact coordinates were in the reply. *Repeat:* compare two listings signed out and read the network reply. | Whole records were returned | Only public fields are sent | reply inspected; unit tests | Fixed, **live until deployed** |
| F-03 | Project and developer pages | P1 | Private listing-photo addresses were in the page source | Same | Fields removed | served HTML searched | Fixed, **live until deployed** |
| F-04 | Search by area | P1 | A small search circle could reveal where a home is | The filter used private coordinates | Uses public locality centres | `tests/phase06-07-search-map.test.ts` | Fixed, **live until deployed** |
| F-05 | Buyer dashboard | P1 | "Saved" and "My Enquiries" sent buyers back to the results page | The access rule blocks buyers from every dashboard page | New pages `/saved` and `/my-enquiries`; the rule is unchanged | browser | Fixed |
| F-06 | Listing cards | P1 | Listings without a viewable photo showed another building | Stock photo used as a fallback | Drawings with an honest label | browser; media tests | Fixed |
| F-07 | Saved-search alerts | P1 | An alert for "2 BHK under ₹90 lakh" sent every home in the city | Only purpose and city were compared | Alerts run the page's own search | `tests/phase11-saved-and-alerts.test.tsx` | Fixed |
| F-08 | Posting form, photos | P1 | A photo could vanish when two uploads finished together | Each upload saved an old copy of the list | Adds to the current list | `tests/phase13-posting.test.tsx` | Fixed |
| F-09 | Posting form, address | P1 | City and PIN were already filled with a guess | Default values | Empty until chosen | browser; unit test | Fixed |
| F-10 | `/properties?city=…` | P1 | An unknown city listed all homes; a one-letter city crashed the page | Bad values were ignored or not caught | Zero results with a message | browser | Fixed |
| F-11 | Data layer | P1 | Signed-in pages read every account and grew slower with each new user | Whole collections were loaded | Keyed reads | [performance report](PROPERTY25_PERFORMANCE_REPORT.md) | Fixed (part of it remains, see F-40) |
| F-12 | Property page, broker public page | P1 | Brokers nobody had checked were shown as "Verified Channel Partner" or "Verified Partner" | Broker access is approved automatically and stored as verified | Automatic approval no longer counts; a review is required | `tests/broker-verified-badge.test.ts`; test 1b in `tests/be08-broker-agency-builder-unit.test.ts`; browser | Fixed, **live until deployed** |
| F-31 | Listing cards, My Enquiries | P2 | A photo that failed before the page was ready stayed as a broken picture. *Repeat:* block photo requests on a slow connection. | The browser reports the failure once, before React listens | Shared check after start-up ([use-settled-image.ts](../../../src/components/ui/use-settled-image.ts)) | 6 of 6 slow and fast loads; `tests/settled-image.test.tsx` | Fixed |
| F-32 | Posting form | P3 | Without photo storage, sellers saw names of server settings | Technical message passed on | Plain sentence; the admin still sees the cause | browser | Fixed |
| F-33 | `e2e/` specs | P2 | 13 of the project's own browser specs fail, on the older build too | They expect the earlier brand, the earlier locked launch mode and sample listings | None: they need rewriting for the present product | run on both builds | Open |
| F-13 | Texts across the site | P1 | Pages, search descriptions and emails called listings, buyers and enquiries "verified" | Fixed wording | Removed where no check exists | search of the source; browser on main pages | Fixed in code. **Text saved in the live CMS must be edited in the admin** |
| F-14 | Project visits | P1 | Visit times used the visitor's own time zone | No time zone given | Indian time everywhere | `tests/phase12-enquiries.test.tsx` | Fixed |
| F-15 | Broker leads | P1 | One incomplete lead made the whole list fail | No check for a missing enquiry | The lead is skipped | browser | Fixed |
| F-16 | Property page | P2 | The page scrolled itself on opening | A section took focus on load | Removed | browser | Fixed |
| F-17 | Header, 420–460 px | P2 | "Post Property" ran past the edge | City label shown too early | Label appears from 520 px | 15-width audit | Fixed |
| F-18 | Dialogs | P2 | Closing a dialog lost the keyboard position | Dialogs opened from code have no trigger | Shared focus-return helper | keyboard script | Fixed |
| F-19 | Dashboards, admin | P2 | 162 labels not tied to fields; 64 menus and buttons without a name | Markup | Linked and named | automatic check, signed in | Fixed |
| F-20 | Fact lists | P2 | Invalid list markup | Markup | Corrected | automatic check | Fixed |
| F-21 | Page titles | P2 | Site name twice on project, builder, locality, compare and other pages | Template added to finished titles | Full titles | crawl | Fixed |
| F-22 | City searches | P2 | Rent and sale pages of a city had the same title | Purpose missing | "Properties for Rent in Noida" | crawl | Fixed |
| F-23 | Sitemap | P2 | Listed cities with nothing to show | No filter | Only cities with listings or their own text | crawl | Fixed |
| F-24 | CMS pages | P2 | Wrong canonical address when none was entered | Bad fallback | Own address | crawl | Fixed |
| F-25 | Offer dialog | P2 | Opened over search and over the posting form | Timer | Opens from its buttons, and once on advertiser pages when nobody is typing | browser | Fixed |
| F-26 | Property page, RERA | P2 | Tick mark beside a number the advertiser had only typed in | Wording and icon | "RERA No. Disclosed", no tick | source; unit tests | Fixed |
| F-27 | Contact forms | P2 | Past visit times could be picked; errors showed codes | Missing checks | Disabled; plain sentences | browser | Fixed |
| F-28 | Saved searches | P2 | "Instant" alerts were offered, but the job runs daily | Wording | Option removed | unit test | Fixed |
| F-29 | Homepage | P2 | Page rendered twice in 8 of 120 loads (React error 418) | Bug in React | Small build-time patch | 0 of 220 loads | Fixed. Remove on Next 16 |
| F-30 | Developer emails | P2 | Link led to an admin page developers cannot open | Wrong link | Their own leads page | unit test | Fixed |
| O-01 | Map tiles | P1 | The map uses OpenStreetMap's public tiles. They are not meant for commercial traffic and may not draw India's borders as Indian rules require | No provider chosen | None | – | **Open, owner** |
| O-02 | Photographs | P1 | No record of source or licence | Not recorded | None | – | **Open, owner** |
| O-03 | Payment in the browser | P1 | The Razorpay window was never opened | No test keys | None | server rules pass 101 tests with a simulated gateway | **Not verified** |
| O-04 | Email, storage, OTP | P1 | Real delivery was not tried | Outside services | None | queues and rules tested | **Not verified** |
| O-05 | Content security policy | P2 | Only reports, does not block | Setting `CSP_ENFORCE` | None: a hosting decision | response headers | Open, owner |
| O-06 | Dependencies | P2 | 9 advisories: 6 high, 3 moderate | Old versions | None | [security review](PROPERTY25_FRONTEND_SECURITY_REVIEW.md) | Open |
| F-40 | Data layer | P2 | Some collections, including view history, are still read whole | Earlier design | None | source | Open. **Fix before thousands of listings** |
| O-07 | Cold start | P2 | The first visit to a new server is slow (about 3.7 s locally) | Size of the server code | None | measured | Open |
| O-08 | Dashboard text | P3 | Many labels in the admin and broker screens are 10–11 px | Earlier design | None | source | Open |
| O-09 | Unknown property, city, project or builder | P3 | Status 200 instead of 404. The page says it is not available and is `noindex` | The page is already being sent when the lookup ends | None | crawl | Open |
| O-10 | Property page | P3 | `parentNode` error in the console under heavy load, no visible effect | React streaming | None | 3 of 36 loads, same content in all | Open. Retest on Next 16 |
| O-11 | Map | P3 | Cluster markers can overlap when zoomed out | Close localities | None | automatic check | Open; the list is an equal alternative |
| O-12 | Old names | P3 | Some file names and one guide address use earlier brands | History | None | source | Open |
| O-13 | Unused code | P3 | 36 files are not used by any page; many are used only by tests | History | None | import scan | Open; list in [limitations](PROPERTY25_REMAINING_LIMITATIONS.md) |
| O-14 | Buyers | P3 | Cannot open dashboard notifications or settings | Existing access rule | None | browser | Open, owner |

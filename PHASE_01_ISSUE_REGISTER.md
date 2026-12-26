# Phase 01 issue register

Status on 26 December 2026. Evidence comes from the live site (41 routes at 390 and 1440 px), a local build of the committed code, a local build of the changed code, and the source.

**Class:** A = frontend defect, B = backend or data dependency, C = intentional business requirement, D = future enhancement.
**Status:** Fixed = changed in this phase and checked. Open = not changed.

## Summary

| Severity | Fixed | Open |
| --- | --- | --- |
| Critical | 1 | 0 |
| High | 7 | 8 |
| Medium | 7 | 12 |
| Low | 5 | 6 |

K-06 and K-08 are partly fixed and counted as open. "Fixed" means fixed in the working tree. Nothing has been committed or deployed, so the live site still shows the old behaviour.

## Known issues from the previous audit, rechecked

| ID | Finding | Result | Severity | Class | Decision |
| --- | --- | --- | --- | --- | --- |
| K-01 | Listings share the same category image | Confirmed: all 5 live listings | High | B | Open. Advertisers must supply approved photos. No stock photo is substituted. |
| K-02 | Property photos are hidden until sign-in | Confirmed | High | C | Open. Looks like deliberate policy. Needs a product decision before any change. |
| K-03 | No interactive map for current inventory | Confirmed. The city page says a map provider is still needed. | High | B | Open. Needs a provider and real coordinates. |
| K-04 | Rental search is empty | Confirmed: 0 properties | High | B | Open. The page shows an honest "No Matching Results". |
| K-05 | No new projects are published | Confirmed | Medium | B | Open. The page says so plainly. |
| K-06 | "Nearby" recommendations include other cities | Confirmed | Medium | A + B | Heading fixed: "Nearby" is dropped when results include another city. The service that chooses results is unchanged. |
| K-07 | Homepage broker promotion interrupts buyers | Confirmed. A dialog also opens by itself (N-08). | Medium | C | Open. Homepage phase. |
| K-08 | Homepage search is crowded | Confirmed | Medium | A | Partly fixed: the property-type row is readable on phones (N-04). Redesign is a later phase. |
| K-09 | Some city pages are thin | Confirmed: Mumbai has 1 listing | Medium | B | Open. Needs locality data and inventory. |
| K-10 | A public guide URL contains "bhumisetu" | Confirmed: `/guides/how-to-post-and-verify-your-property-on-bhumisetu` | Medium | B | Open. Rename the slug in content and add a permanent redirect. |

Commercial, PG and plots searches also return 0 properties on the live site.

## New findings: fixed

| ID | Finding | Severity | Class | Fix |
| --- | --- | --- | --- | --- |
| N-01 | **Price per sq.ft. carried the wrong area basis.** A live listing showed ₹20,499 as "Carpet basis". That figure is ₹3.45 Cr ÷ 1,683 sq.ft. super built-up. On carpet area it is ₹29,237. | Critical | A | The label now comes from the disclosed area that explains the stored rate. If none does, the detail page says "Area basis not stated". See [rate-basis.ts](src/lib/property/rate-basis.ts). |
| N-02 | "RERA Registered" with a green tick appeared whenever an advertiser typed a number | High | A | Now reads "RERA No. Disclosed" in a neutral tone |
| N-03 | A filter read "Verified / RERA Registered Only" but the backend checks only the verified flag | High | A | Now reads "Verified Listings Only" |
| N-34 | Fixed text called listings, photos, prices and advertisers "verified" with no check behind it. The homepage headed all featured listings "Verified Inventory". | High | A | Wording corrected in 18 files. Real verified badges are unchanged. |
| N-04 | On phones, the property-type chips in search were squeezed into an 80 px column and cut off, on the homepage and search | High | A | One readable, scrollable row |
| N-05 | Text of 9 to 11.5 px across public pages | High | A | 12 px minimum in 137 public and shared files |
| N-06 | Card padding set by a page was ignored from 640 px up, in 100+ places | High | A | Fixed in the shared card |
| N-07 | On the EMI calculator at 1024 px, loan amounts ran off the screen | High | A | Panels stack at that width |
| N-09 | About 43 footer links were under 24 px tall | Medium | A | Larger targets. The homepage went from 44 small targets to 6 on desktop. |
| N-10 | Small buttons, checkboxes and radios were hard to tap | Medium | A | Larger touch area, same appearance |
| N-11 | Form errors were not linked to their inputs for screen readers | Medium | A | The shared field links them automatically |
| N-12 | `/localities/compare` had no main heading | Medium | A | Added |
| N-13 | No shared confirmation dialog, network error or sign-in-needed state | Medium | A | Added |
| N-14 | On the 404 and error pages, the logo tagline squeezed the contact button on narrow phones | Low | A | The tagline hides below 420 px |
| N-15 | The loading skeleton was defined twice, with conflicting rules | Medium | A | One definition |
| N-16 | City median rate was shown without saying that bases vary | Medium | A | Caption added. Calculation: see N-22. |
| N-17 | Obsolete browser policy caused a console warning on every page | Low | A | Entry removed from [next.config.ts](next.config.ts) |
| N-18 | Pagination had contradictory screen-reader markup | Low | A | Fixed |
| N-19 | Toast text could run under its close button | Low | A | Fixed |
| N-20 | Separator bullets in articles were read aloud | Low | A | Hidden from screen readers |

## New findings: open

| ID | Finding | Severity | Class | What is needed |
| --- | --- | --- | --- | --- |
| N-08 | An "early access ₹25" dialog opens by itself after a delay and covers whatever the visitor is doing, including search and property pages | High | C | It is an admin-managed campaign, so its timing was not changed. Decide whether it should appear on search and detail pages. |
| N-35 | Some server-side text still says "verified": default city headings, sample content, fallback advertiser names and enquiry messages. The enquiry consent sentence says "verified advertiser" too. | High | B | Review the wording with whoever owns SEO, content and consent text |
| N-21 | The homepage and property page sometimes log a React page-streaming error (418, or "parentNode" of null). Under heavy load the homepage error appeared in 13 of 160 loads on the committed code and 17 of 160 on the changed code. On the property page it was 7 of 89 and 6 of 86. All content still appeared and the contact dialog still opened. | Medium | A | Cause not found. Investigate early in Phase 02. |
| N-36 | On phones, the sort options on `/search` stack into a tall column above the results | Medium | A | Search phase |
| N-22 | Rates have no stored basis, and the city median mixes carpet and super built-up rates | High | B | Store the basis with each rate, then calculate medians per basis |
| N-23 | A live listing shows the advertiser "Sasti Properties Verified Desk", an old brand | High | B | Correct the record in the database |
| N-24 | Admin, broker, owner and dashboard screens still use text under 12 px | Medium | A | Later dashboard phases. These need signed-in testing. |
| N-25 | Heading levels skip on search, properties, login, register, FAQ, societies, blog, guides and 404 | Medium | A | Fix with each page's redesign |
| N-26 | Raw controls bypass shared components: 785 buttons, 215 selects, 437 inputs | Medium | A | Replace gradually, page by page |
| N-27 | Overlapping scales for layers, motion and radius | Medium | A | Merge after dashboard testing |
| N-28 | `components/marketplace` duplicates the property components and is used only by the showroom and one test | Low | A | Retire with owner approval |
| N-29 | Internal keys, cookies and asset files still use old brand names | Low | A | Leave alone, or migrate carefully. Renaming cookies or storage keys would sign people out or lose saved data. |
| N-30 | EMI chart axis labels are 10 px | Low | A | Calculator phase |
| N-31 | `/home-loans` returns 404 on the live site | Low | C | Behind a rollout gate in the code |
| N-32 | `/market-intelligence/trends` returns 404 on the live site | Low | C | Behind a rollout gate in the code |
| N-33 | The machine runs Node 20 while the project asks for 22 | Low | D | Align before release |

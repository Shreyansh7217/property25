# Property25 — Final audit

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

**Decision: NOT READY FOR PRODUCTION**, until payment, delivery, map licence and photo rights are confirmed. The code itself has no known critical or high defect left. Reasons and next steps: [production readiness](PROPERTY25_PRODUCTION_READINESS.md).

**Most urgent:** the committed code, which the live site runs, sends owner names, coordinates and private photo addresses in some replies. This work closes that, but only once deployed. The live site itself was not rechecked.

## Results

| Check | Result |
|---|---|
| Tests | 1,173 pass, 0 fail, 3 skipped (they need a cloud database) |
| Type check and lint | clean |
| Production build | builds, starts and serves all routes tested |
| Hero searches against the database | 55 of 55 |
| Public pages, 15 widths | 660 loads (44 addresses × 15 widths), no sideways overflow |
| Signed-in pages, 6 widths | 234 loads (39 addresses × 6 widths), no sideways overflow, no error pages |
| Keyboard | 17 of 17 pass |
| Edge cases | 13 of 13 pass |
| Phone score, homepage | 85 → 92 |
| Weight per page | about half |

## Earlier phases

| Phase | State | Code |
|---|---|---|
| 01 Foundation, design system | Fully implemented | committed |
| 02 Navigation | Fully implemented | committed |
| 03 Hero and search | Fully implemented | committed |
| 04 Homepage | Fully implemented | committed |
| Performance | Partly: some collections are still read whole; cold start unchanged | committed, with later changes not committed |
| 05 Property cards | Fully implemented | not committed |
| 06 Results and filters | Partly: no counts beside filters, no "recently updated" sort | not committed |
| 07 Map | Partly: needs a licensed provider | not committed |
| 08 Property page | Fully implemented | not committed |
| 09 Cities and localities | Fully implemented; content depends on live data | not committed |
| 10 Projects and builders | Fully implemented; no live projects yet | not committed |
| 11 Saved and compare | Partly: no collections (no storage for them) | not committed |
| 12 Enquiries | Fully implemented; real delivery requires verification | not committed |
| 13 Posting | Fully implemented; payment window and storage require verification | not committed |
| 14 Pictures | Partly: no new photographs, rights unconfirmed | not committed |
| 15 Responsive and accessibility | Fully implemented in Chromium; other browsers require verification | not committed |

## Found and fixed in the final audit

- Five broker pages could stay broken after a restart until the next one (F-01).
- Brokers nobody had checked were shown publicly as "Verified Channel Partner" (F-12).
- Photos that failed early stayed as broken pictures (F-31).
- "Verified" claims about listings, buyers and enquiries without any check (F-13).
- One incomplete lead broke a broker's whole list (F-15).
- Doubled titles, wrong canonical addresses, empty cities in the sitemap (F-21 to F-24).

All findings: [issue register](PROPERTY25_COMPLETE_ISSUE_REGISTER.md).

## Ratings

One reviewer's judgement, after the tests above. Not a user study.

| Area | /10 | Why |
|---|---|---|
| Overall UI design | 7.5 | one set of cards, forms and dialogs; dashboards still have very small text |
| UX and usability | 7.5 | main paths work without dead ends; nobody tested it with users |
| Branding | 7 | consistent logo and colours; earlier names remain in some files and one address |
| Homepage | 7.5 | links and counts match; some stock photography |
| Search | 8 | 55 of 55 searches equal the database |
| Filtering | 7.5 | address, back button and chips work; no counts beside options |
| Property cards | 8 | honest pictures, facts by type |
| Property detail pages | 8 | clear order, private data protected |
| Maps and location | 6 | works, but by locality only and without a licensed provider |
| City and locality experience | 7 | good structure, little live content |
| Projects and builders | 7 | complete pages, no live projects |
| Lead generation | 7.5 | routing and consent verified; delivery not |
| Property posting | 7.5 | safer form; payment not run in a browser |
| Mobile responsiveness | 8 | no overflow at 15 widths; no real phone used |
| Loading performance | 7.5 | half the weight; blocked time still over 200 ms on some pages |
| Accessibility | 7.5 | automatic and keyboard checks good; no screen reader |
| SEO | 7.5 | clean crawl; some equal titles and soft 404s |
| Frontend security | 7 | leaks closed in code; old packages, policy only reporting |
| Code maintainability | 6 | good tests; very large files, 36 unused files, custom data layer |
| Production readiness | 5.5 | payment, delivery, map licence and other browsers unconfirmed |

**Average: 7.2.**

- **Strongest:** search accuracy, property pages, honest wording.
- **Weakest:** launch readiness, map, code size.
- **Against large portals:** the pages cover the same main steps as those portals could be seen to offer. They have far more homes, exact maps, instant alerts and direct calling. See [benchmark](PROPERTY25_COMPETITOR_BENCHMARK.md).

## First improvements

1. Deploy through a preview, to close the leaks.
2. Test one payment, one upload and one email.
3. Choose the map provider.
4. Get listings with real photos.
5. Finish the data-layer work before listings reach the thousands.

## Tests changed

Some existing tests were edited because behaviour or names changed on purpose: button names, five remembered listings instead of four, a chart role, one database label, and choosing a city before saving a draft. Each still checks the same thing. New tests cover Phases 05–15, the restart fault, the broker badge and early photo failures.

## Method and limits

The last fixes (photo failures, broker badge, two texts) came after the long runs. Tests, type check, lint, build, search, keyboard, enquiry, saving, filters, homepage and edge cases were repeated on the final build. The 15-width, signed-in, link, city, search-engine and speed runs were not: they used builds from the same evening without those fixes.

Browser: Chromium through Playwright. **Hercules, the project's required end-to-end tool, could not start**: its configured program does not exist on this machine. Safari, Firefox, real phones and screen readers were not used. Before and after pictures are in the phase folders under [docs/ui-redesign](../).

## Documents

[Features](PROPERTY25_FEATURE_VERIFICATION_MATRIX.md) · [Issues](PROPERTY25_COMPLETE_ISSUE_REGISTER.md) · [Competitors](PROPERTY25_COMPETITOR_BENCHMARK.md) · [Performance](PROPERTY25_PERFORMANCE_REPORT.md) · [Accessibility](PROPERTY25_ACCESSIBILITY_REPORT.md) · [SEO](PROPERTY25_SEO_AUDIT.md) · [Security](PROPERTY25_FRONTEND_SECURITY_REVIEW.md) · [Readiness](PROPERTY25_PRODUCTION_READINESS.md) · [Deployment](PROPERTY25_DEPLOYMENT_CHECKLIST.md) · [Limitations](PROPERTY25_REMAINING_LIMITATIONS.md)

# Phase 13 — Property posting report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.** Screenshots: [docs/ui-redesign/phase-13-posting/](docs/ui-redesign/phase-13-posting/).

## Problems found and fixed

| # | Problem | Fix |
|---|---|---|
| 1 | The form started with a city already chosen and a guessed PIN code, so a hurried owner could publish in the wrong place | Both start empty and must be filled in |
| 2 | **Photos could be lost** when several uploads finished at the same moment | Each finished photo is added to the current list; a test covers it |
| 3 | Unsaved edits could be lost when moving between steps | The draft saves on every step change, and the form shows whether there are unsaved edits |
| 4 | After "Next", phones stayed scrolled at the bottom of the new step | The page moves to the top of the step and puts focus there |
| 5 | Phones showed two rows of Back and Next buttons | One row |
| 6 | The early-access offer could open over a half-filled form | It waits while someone is filling the form in (Phase 15) |

## Files

[property-posting-wizard.tsx](src/components/posting/property-posting-wizard.tsx), [property-media-uploader.tsx](src/components/posting/property-media-uploader.tsx), [dynamic-property-fields-step.tsx](src/components/posting/dynamic-property-fields-step.tsx), [post-property-landing.tsx](src/components/posting/post-property-landing.tsx), [property-posting.ts](src/validations/property-posting.ts). No component was replaced.

## Business rules kept

| Rule | Value in the code |
|---|---|
| Broker listing | ₹25 each, at least five at a time; renewal ₹49 |
| Owner listing | ₹99; renewal ₹149 |
| Length | 30 days, counted from publication |
| Review | a listing is not public until it is paid for and approved |

These are unchanged. A test compares the fees shown on the page with the ones the server charges.

## Tested

| Check | Result |
|---|---|
| Owner opens the form on a phone: no city chosen, one Next button | pass |
| Empty step is blocked with a message | pass |
| Draft is saved, and can be resumed from the dashboard | pass |
| No overflow at 320, 390, 768 and 1440 px | pass |
| Server refuses files that are not images | refused by content, not by name: unit tests cover SVG, HTML and disguised programs. Real storage was not available |
| Payment rules: one charge per listing, repeated callbacks, bad signatures, refunds, renewals | 63 database tests and 38 rule and webhook tests pass, with the payment company simulated |

Whole suite, lint, types and build: see the [final audit](docs/ui-redesign/final-audit/PROPERTY25_FINAL_AUDIT_REPORT.md). Speed is in the [performance report](docs/ui-redesign/final-audit/PROPERTY25_PERFORMANCE_REPORT.md); the posting form itself was not measured with Lighthouse.

## Not tested

- **A real or sandbox Razorpay payment in the browser.** No test keys were available, and real payments were not allowed.
- Uploading a photo to the live storage service.
- Publishing a listing on the live site.

## Limits

- After a reload the form opens at step 1. The draft is safe and is resumed from the dashboard.
- Voice input, automatic descriptions and automatic price suggestions were not added. They need services the project does not have.

Regressions found: none in the tests above.

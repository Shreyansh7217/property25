# Phase 08 — Property data verification

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Field | Rule |
|---|---|
| Price, rent, lease | stored amount, Indian grouping; rent says "/month" |
| Rate per sq ft | price divided by the area named beside it |
| Areas | carpet, built-up, super built-up and plot are never swapped or guessed |
| Missing value | the row is left out; nothing is filled in |
| "Verified" | only from the stored verification status |
| RERA | shown as stated by the advertiser |
| Advertiser role | owner, broker, agency or builder from the account; a broker is never shown as an owner |
| Loan estimate | labelled as an estimate, with its inputs visible |

Unit tests: `tests/phase08-10-detail-city-project.test.tsx`, `tests/property-detail.test.ts`.

Not covered: whether what advertisers typed in live listings is true.

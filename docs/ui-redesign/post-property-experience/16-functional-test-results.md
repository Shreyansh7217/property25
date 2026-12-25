# 16 — Functional Test Results (Phase 24)

## Dedicated Phase 24 Test Suite (`tests/phase24-post-property.test.tsx`)
All **8/8** new Phase 24 tests pass:
1. Transparent Owner (`₹99`, `₹149` renewal) and Broker (`₹25`, minimum 5 = `₹125`, `₹49` renewal) role cards with exact `/register?accountType=OWNER&redirectTo=%2Fpost-property` and `/register?accountType=BROKER&redirectTo=%2Fpost-property` links and zero `"Free Listing"` claims.
2. Hero preview card explicitly labeled `"Illustrative Preview"` with primary/secondary CTA hierarchy.
3. `Offer25Presentation` zero upfront payment disclosure + `LAUNCH_WAITLIST_OPEN_EVENT` dispatch.
4. `PropertyListingPreview` + `ListingCompletenessIndicator` live INR formatting, RERA badge, Residential specs, and `5/5` readiness calculation.
5. Plot/Land category preview hiding Residential BHK & Furnishing while showing live Acres conversion (`43,560 sq.ft. Plot (1.00 ac)`).
6. Commercial lease preview displaying Washrooms and `/ mo` suffix without BHK.
7. Full multi-step `PropertyPostingWizard` run switching from Residential (`bedrooms: 3`) to Plots & Land (`Residential Plot`), verifying live `266.7 sq.yd.` helper, hidden bedroom field, live `title/160` and `description/6000` counters, Step 9 Review `Edit Pricing & Possession` jump preserving state, Super Admin submission confirmation with `Ref: P25-99421`, and pruned `bedrooms: null` / `furnishingStatus: null` in the submitted POST payload.
8. `PropertyMediaUploader` cover photo swap (`Set Cover`), left/right reordering, cover auto-promotion on primary deletion, and oversized file (`> 1 MB`) rejection alert.

## Preserved Existing Suites (All Passing)
- `tests/property-posting-ui.test.tsx`: **4/4 passed** (live schema fetch, INR `₹2.45 Cr` preview, SVG block & upload, SellerPropertiesManager, AdminPostingSettingsConsole).
- `tests/property-posting.test.ts`: **6/6 passed** (API mutation, optimistic locking, moderation rules).
- `tests/listing-payments-rules.test.ts`: **32/32 passed** (Owner `₹99`/`₹149` and Broker `₹25` min 5/`₹49` pricing math).
- `tests/listing-payments-database.test.ts`: **63/63 passed**.
- `tests/listing-form-values.test.ts`: **6/6 passed**.
- `tests/early-access-once-and-unlocked.test.tsx`, `tests/early-access-capture.test.ts`, `tests/early-access-model.test.ts`: **8/8 passed**.
- `tests/ui08-production-readiness.test.tsx`: **passed** (0 contrast violations, 0 Tailwind v4 violations).
- `tests/ui-component-library.test.tsx`: **passed**.

## Full Vitest Suite Summary (`npm test`)
- **840/841 runnable tests passed** (`114/115` runnable test files passed, 3 intentionally skipped environment-gated tests).
- **Pre-existing Unrelated Failure (1 test — untouched):** `tests/broker-agency.test.ts:884` (`periodViews` expects `12`, receives `0` because the hardcoded fixture date `2026-11-15` fell outside the rolling 30-day analytics window on `2026-12-15`). Zero Phase 24 regressions.

## Live Playwright Browser Checks (Zero Real DB Writes / Payments / OTPs)
- Production `/post-property`: HTTP `200`, `0` console errors, `0` page errors, `0` failed requests, `5/5` images loaded, `10/10` viewports `0px` overflow, FAQ accordion toggles interactively, Owner/Broker `/register` links pre-select exact account types, ₹25 modal opens Step 1 → Step 2 with **unchecked** `contactConsent` checkbox and `"No payment is being collected now."` notice.
- Interactive 9-step Wizard (dev showroom harness): `0` console errors, `0` page errors, `0` overflow across Desktop (`1440px`) and Mobile (`390px`), verifying Purpose → Category → Location → Residential/Commercial/Land Specs → Pricing → Media Uploader → Review + Edit jump → Mobile Preview Dialog.

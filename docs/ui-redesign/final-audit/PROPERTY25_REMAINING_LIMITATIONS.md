# Property25 — Remaining limitations

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

## Needs a decision or action from the owner

| Item | Why it matters |
|---|---|
| Map provider and India's border style | terms of use and Indian law |
| Rights to the photographs; whether city photos show their city | copyright and honesty |
| Razorpay test payment, email, storage and OTP on a preview | money and contact depend on them |
| Wording saved in the live CMS | may still claim checks nobody made |
| Early-access offer: when it should open | campaign rule |
| Buyers' access to dashboard notifications and settings | existing access rule |
| Original project photo with a GPS position in Git history | needs history rewriting |

## Not tested

Hercules end-to-end tool (its configured program does not exist on this machine), Safari, Firefox, real phones, screen readers, the live site, real payments, real messages, and heavy traffic.

## Technical debt

- Some collections are read whole. Fix before listings reach the thousands.
- The saved-search job checks 20 searches a day in rotation.
- The React patch must be removed when moving to Next 16.
- Small text (10–11 px) remains in admin and broker screens.
- Locality rental yield can rest on as few as three homes for sale and three for rent. It is labelled with its sample.
- A retry key sent with an enquiry returns that enquiry's number to whoever knows the key. The key is random, so the risk is low.

## Not built, because the data or service does not exist

Counts beside filters, "recently updated" sort, exact 6+ BHK, saved collections, commute search, school or crime data, builder ratings, reviews, virtual tours, instant alerts.

## Files no page uses

Not deleted, because tests or scripts use many of them. Remove them in a separate change:

- `src/models/FeatureFlag.ts`
- `src/models/Category.ts` (used by tests or scripts)
- `src/models/CmsPage.ts`
- `src/models/MediaAsset.ts`
- `src/models/index.ts` (used by tests or scripts)
- `src/models/User.ts`
- `src/validations/enquiry.ts` (used by tests or scripts)
- `src/components/home/residential-commercial-section.tsx` (used by tests or scripts)
- `src/components/home/homepage-sections.tsx` (used by tests or scripts)
- `src/components/loading/category-skeletons.tsx` (used by tests or scripts)
- `src/components/loading/index.ts` (used by tests or scripts)
- `src/components/property/discovery-sections.tsx` (used by tests or scripts)
- `src/components/property/category-discovery-browser.tsx` (used by tests or scripts)
- `src/components/projects/project-compare-ready.tsx` (used by tests or scripts)
- `src/components/brand/architectural-primitives.tsx` (used by tests or scripts)
- `src/components/website/property-calculators-views.tsx` (used by tests or scripts)
- `src/components/search/search-input.tsx`
- `src/components/search/filter-section.tsx`
- `src/lib/maps/routing-provider.ts` (used by tests or scripts)
- `src/lib/crm/lead-distribution.ts` (used by tests or scripts)
- `src/lib/locations/locality-importer.ts` (used by tests or scripts)
- `src/lib/calculators/property-calculators.ts` (used by tests or scripts)
- `src/modules/organizations/service.ts`
- `src/modules/appointments/service.ts`
- `src/modules/auth/service.ts`
- `src/modules/listing-payments/migrate-periods.ts` (used by tests or scripts)
- `src/modules/users/service.ts`
- `src/modules/enquiries/service.ts`
- `src/modules/notifications/demo-seed.ts`
- `src/modules/billing/service.ts`
- `src/modules/moderation/service.ts`
- `src/modules/media/demo-seed.ts`
- `src/design-system/index.ts` (used by tests or scripts)
- `src/design-system/normalization/third-party.ts`
- `src/design-system/foundations/icons.ts`
- `src/design-system/foundations/index.ts`

Also unused: five photos in `public/images/properties/`, and `property25-mark.png`, `land-space-finder-og.png` and `land-space-finder-favicon.svg` in `public/branding/`.

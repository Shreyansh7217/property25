# Phase 05 — Property card report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.** Screenshots: [before and after](docs/ui-redesign/phase-05-property-cards/).

One card is now used on the homepage, results, map, city, project, saved and recommendation lists. It shows price, title, place, the facts that matter for that property type, who listed it, and the same three actions everywhere: share, compare, save.

## Fixed

1. **Listings without a viewable photo showed a stock photo of another building.** They now show a drawing of the property type and say "No photos added yet" or "8 photos · Sign in to view".
2. **Guests could not save.** They can now save on their device; the list joins the account at sign-in, without duplicates.
3. **Compare opened a popup with its own rules.** The popup is gone; a tray leads to the Compare page (up to four listings).
4. Cards for plots, PG and commercial listings no longer show home fields such as BHK.
5. The advertiser is named by role. Brokers are never called owners, and "Verified" appears only when the record says so.

## Kept

Photos still need sign-in and a mobile number. Enquiry, save and compare routes are unchanged.

Not tested: Hercules (its server does not start on this machine), Safari, Firefox, real phones, and the live site.

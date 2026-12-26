# Phase 08 — Property detail report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.** Screenshots: [before and after](docs/ui-redesign/phase-08-property-detail/).

The page now follows the order a buyer asks questions: photos, price and key facts, full details, costs, the area, the project and developer, similar homes. The enquiry panel stays beside the text on wide screens and as a bar at the bottom on phones.

## Faults fixed

1. **The page scrolled itself on opening.** It now opens at the top.
2. The loan calculator took a full screen; it is folded and opens on request.
3. RERA wording suggested checks that nobody had made. It now says what the advertiser stated and where to check it.
4. The map loaded for every visitor. It now loads when reached.
5. Lists of facts were marked up wrongly for screen readers (fixed in Phase 15).

## Kept

Sign-in and mobile number are still required for photos and the exact location. Enquiry, callback, visit and phone-reveal rules are unchanged. Sections without data are left out.

Not tested: Hercules (its server does not start on this machine), Safari, Firefox, real phones, and the live site.

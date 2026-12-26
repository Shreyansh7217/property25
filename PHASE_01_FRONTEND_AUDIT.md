# Phase 01 frontend audit

26 December 2026. Scope: the shared frontend and the public site. This phase did not redesign any page, and it does not make the marketplace production-ready.

## Conclusion

Property25 has a sound base: consistent branding, accessible Radix components, a central set of design tokens and good test coverage. The biggest problem was trust, not styling. Some prices per sq.ft. named the wrong area basis, an advertiser-typed RERA number was presented as a confirmed registration, and fixed text called unverified listings "verified". These are fixed in the frontend. Some server-side wording remains (N-35).

What remains is mostly inventory, photos and map data. Two frontend matters should come first in Phase 02: an intermittent page-streaming error on the homepage and property page, and the promotional dialog that covers search and property pages.

## What was audited

| Area | Coverage |
| --- | --- |
| Live public site | 41 routes at 390 and 1440 px, signed out |
| Local build with test data | 30 public routes at 320, 375, 390, 414, 768, 1024, 1280, 1440 and 1920 px |
| Source code | Shared components, tokens, styles, property, search, navigation, calculators and forms |
| Admin, broker, owner and customer dashboards | **Source only.** No signed-in access was available, so no dashboard page was tested in a browser. |
| Live property photos | **Not seen.** They require sign-in. |

The project has 253 page files, including 63 public, 94 admin and 69 dashboard pages.

## Technical base

| Item | Finding |
| --- | --- |
| Framework | Next.js 15.5, React 19, TypeScript, Tailwind 3.4 |
| Components | Radix primitives with class variants. No dependency was added. |
| Icons | Lucide |
| Fonts | Manrope for headings, Inter for interface text |
| Design tokens | [src/design-system](src/design-system) feeds Tailwind. Theme variables are in [globals.css](src/styles/globals.css). |

## Findings by area

**Trust and data.** The rate per sq.ft. was labelled "Carpet basis" whenever a carpet area existed, even if the rate had been calculated on super built-up area. On one live listing this understated the carpet rate by about 30%: ₹20,499 shown against ₹29,237 actual.

**Typography.** Sizes from 9 to 11.5 px were common in labels, badges and metadata.

**Shared components.** Card padding set by individual pages was silently ignored from 640 px up. Form errors were not linked to their inputs. There was no shared confirmation dialog.

**Responsive.** The live site had no horizontal page overflow. Two contained layouts were broken: property-type chips on phones, and the EMI breakdown at 1024 px. Both are fixed.

**Accessibility.** On the live routes tested there were no unnamed controls, duplicate IDs or missing image descriptions. Footer links were too small to tap comfortably, and several pages skip heading levels.

**Loading, empty and error states.** Empty searches and the projects page are honest about having no inventory. A network-error state and a sign-in-needed state were missing from the shared set and have been added.

**Consistency.** Older style classes sit alongside the newer token system. Admin and dashboard screens rely heavily on raw controls and unapproved Tailwind colours.

The full list, with severity and class, is in the [issue register](PHASE_01_ISSUE_REGISTER.md).

## What was preserved

The brand palette, logo, routes, query parameters, authentication, registration, moderation, pricing, payments, API contracts, database schema and dashboards were not changed. No feature was removed.

Some visible wording did change: the RERA badge, the verified-listings filter and unsupported "verified" claims. The filter returns the same results as before.

## Recommended for Phase 02

1. Find and fix the intermittent page-streaming error (N-21).
2. Decide where the ₹25 early-access dialog may appear (N-08).
3. Decide whether at least one property photo can be shown without sign-in (K-02).
4. Correct the remaining "verified" wording (N-35), the old "Sasti Properties" advertiser record and the Bhumisetu guide URL (N-23, K-10).
5. Plan a stored area basis for rates, then recalculate city medians per basis (N-22).
6. Fix heading levels as each page is redesigned (N-25).
7. Provide a test account for each role, so dashboards can be tested before their text sizes are changed (N-24).

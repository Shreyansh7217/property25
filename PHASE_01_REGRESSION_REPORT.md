# Phase 01 regression report

26 December 2026. The changes are in the working tree only. Nothing was committed, pushed or deployed.

## Result

No regression from this phase is known in the public site. **Signed-in dashboards were not tested in a browser**, and they use some of the changed shared components. Check them before release.

This phase prepares the frontend foundation. It does not make the marketplace production-ready.

## Checks on the final code

| Check | Before | After |
| --- | --- | --- |
| Lint | Pass | Pass |
| Typecheck | Pass | Pass |
| Unit and component tests | 1,038 passed, 3 skipped | 1,049 passed, 3 skipped |
| Production build | Pass | Pass |
| 30 public routes at 9 widths (270 loads) | Not run at all 9 widths | All loaded. No sideways overflow, broken images, unnamed controls or duplicate IDs. |
| 15 interaction checks | Same results where compared | 15 of 15 pass |

The 404 test route returned 404 at all nine widths, as intended.

**Test environment:** production builds of the committed code and the changed code, run side by side on one temporary in-memory database with five made-up listings. No live data was changed, and no enquiry, payment or listing was submitted.

## Interaction checks

Homepage search, sorting with filters kept, mobile filter drawer, adding to compare, quick specs dialog, list and grid switch, mega menu, mobile menu, mobile footer, contact dialog (opened, not submitted), login validation, EMI calculation, 404 recovery, skip link and reduced motion.

Four of these failed at first. The cause was the test script, which looked for the wrong page or controls. With the script corrected, all four pass on both the old and new code.

## Before and after

| Measure | Before | After |
| --- | --- | --- |
| Rate label on a super built-up rate | "Carpet basis" | "Super Built-up basis" |
| Text under 12 px on tested public pages | Common | Only 6 chart labels on the EMI calculator |
| Homepage tap targets under 24 px, desktop / phone | 44 / 13 | 6 / 1, measured mid-phase |
| Console warning from an obsolete browser policy | Every page | Gone |

Screenshots, old on the left and new on the right:

- [Search, desktop](docs/ui-redesign/phase-01-foundation/search-desktop-before-after.jpg)
- [Property page, desktop](docs/ui-redesign/phase-01-foundation/property-desktop-before-after.jpg)
- [Search and property page, phone](docs/ui-redesign/phase-01-foundation/search-and-property-mobile-before-after.jpg)

## Problems this phase caused, then fixed

Raising the smallest text to 12 px cut off some card labels and state names, and pushed the early-access badge into the logo on phones. A comparison of old and new pages at five widths found these, and they were corrected. A few short labels still wrap onto a second line at some widths.

## One existing test was changed

[property-detail.test.ts](tests/property-detail.test.ts) expected the wrong rate: ₹10,000 on carpet area for a ₹2 Cr home with 1,500 sq.ft. carpet and 2,000 sq.ft. super built-up. It now expects ₹13,333 on carpet and ₹10,000 on super built-up. **Please confirm this rule.**

Eleven new tests are in [phase01-foundation.test.tsx](tests/phase01-foundation.test.tsx).

## Not tested

| Item | Reason |
| --- | --- |
| Admin, broker, owner and customer dashboards in a browser | No signed-in access |
| Real sign-in, registration, posting, enquiry delivery and payment | Not submitted, by instruction. Automated tests only. |
| Property photos after sign-in | No signed-in access |
| Interactive map with real coordinates | No provider or coordinates |
| Hercules test runner | Its configured path in `.mcp.json` belongs to another computer. Playwright was used instead. |
| Safari, Firefox and physical phones | Only Chromium was used |

## Known remaining fault

The homepage and property page sometimes log a React page-streaming error. It also happens on the original code, and no content was lost when it did. See N-21 in the [issue register](PHASE_01_ISSUE_REGISTER.md).

## Files

166 tracked files changed. Most edits are the text-size change.

New: [rate-basis.ts](src/lib/property/rate-basis.ts), [phase01-foundation.test.tsx](tests/phase01-foundation.test.tsx), three screenshots and six reports.

- **Other** (2): `next.config.ts`, `tests/property-detail.test.ts`
- **src/app** (19): `(public)/broker/onboarding/page.tsx`, `(public)/categories/[categorySlug]/not-found.tsx`, `(public)/categories/[categorySlug]/page.tsx`, `(public)/categories/page.tsx`, `(public)/cities/[citySlug]/[localitySlug]/page.tsx`, `(public)/cities/[citySlug]/page.tsx`, `(public)/cities/page.tsx`, `(public)/developers/[slug]/page.tsx`, `(public)/developers/page.tsx`, `(public)/localities/compare/page.tsx`, `(public)/owner/[publicIdentifier]/page.tsx`, `(public)/post-property/page.tsx`, `(public)/projects/[slug]/not-found.tsx`, `(public)/projects/page.tsx`, `(public)/properties/page.tsx`, `(public)/property/[slug]/not-found.tsx`, `(public)/search/page.tsx`, `error.tsx`, `not-found.tsx`
- **src/components/auth** (6): `auth-flow-form.tsx`, `auth-inputs.tsx`, `auth-layout.tsx`, `auth-screen.tsx`, `launch-waitlist-gate.tsx`, `phone-completion.tsx`
- **src/components/brand** (2): `architectural-primitives.tsx`, `brand-logo.tsx`
- **src/components/buyer** (1): `buyer-enquiries-view.tsx`
- **src/components/calculators** (8): `affordability-and-downpayment-clients.tsx`, `area-and-yield-clients.tsx`, `calculator-primitives.tsx`, `emi-calculator-client.tsx`, `financial-charts.tsx`, `home-loan-comparison-client.tsx`, `stamp-duty-and-buying-cost-clients.tsx`, `tools-hub-client.tsx`
- **src/components/cms** (1): `cms-sections.tsx`
- **src/components/compare** (4): `add-replace-property-modal.tsx`, `compare-location-map.tsx`, `compare-workspace.tsx`, `floating-compare-tray.tsx`
- **src/components/customer-account** (2): `customer-account-layout.tsx`, `customer-account-overview.tsx`
- **src/components/discovery** (7): `category-and-browse-ui.tsx`, `city-discovery-ui.tsx`, `discovery-primitives.tsx`, `land-area-quick-converter.tsx`, `location-explorer.tsx`, `project-and-developer-ui.tsx`, `state-directory.tsx`
- **src/components/forms** (1): `file-upload-foundation.tsx`
- **src/components/home-loans** (1): `home-loan-discovery-and-apply.tsx`
- **src/components/home** (8): `broker-promo-section.tsx`, `curated-properties-explorer.tsx`, `faq-accordion.tsx`, `featured-property-spotlight.tsx`, `hero-section.tsx`, `home-search-experience.tsx`, `homepage-sections.tsx`, `residential-commercial-section.tsx`
- **src/components/layout** (2): `footer-columns-nav.tsx`, `site-footer.tsx`
- **src/components/locality** (5): `locality-compare-workspace.tsx`, `locality-connectivity-and-pois.tsx`, `locality-intelligence-client.tsx`, `locality-interactive-map.tsx`, `locality-market-insights.tsx`
- **src/components/maps** (2): `leaflet-map-canvas.tsx`, `property-detail-map.tsx`
- **src/components/market-intelligence** (1): `valuation-and-trends-client.tsx`
- **src/components/marketplace** (4): `marketplace-actions.tsx`, `navigation-foundations.tsx`, `property-card-foundation.tsx`, `property-specification.tsx`
- **src/components/navigation** (4): `city-selector.tsx`, `mega-menu.tsx`, `mobile-navigation-drawer.tsx`, `public-account-navigation.tsx`
- **src/components/owner** (1): `owner-property-cockpit.tsx`
- **src/components/posting** (6): `dynamic-property-fields-step.tsx`, `post-property-landing.tsx`, `property-listing-preview.tsx`, `property-media-uploader.tsx`, `property-posting-wizard.tsx`, `public-listing-request-form.tsx`
- **src/components/projects** (8): `developer-project-inventory.tsx`, `project-compare-ready.tsx`, `project-configurations-and-plans.tsx`, `project-contact-panel.tsx`, `project-detail-client.tsx`, `project-gallery-lightbox.tsx`, `project-trust-sections.tsx`, `projects-directory-workspace.tsx`
- **src/components/property** (27): `category-discovery-browser.tsx`, `demo-listing-preview.tsx`, `detail/property-advertiser-sidebar.tsx`, `detail/property-contact-identity.tsx`, `detail/property-contact-modal.tsx`, `detail/property-detail-hero.tsx`, `detail/property-emi-calculator.tsx`, `detail/property-highlights-and-overview.tsx`, `detail/property-listing-metadata.tsx`, `detail/property-location-section.tsx`, `detail/property-media-showcase.tsx`, `detail/property-nearby-facilities.tsx`, `detail/property-price-area-breakdown.tsx`, `detail/property-project-and-developer.tsx`, `detail/property-related-and-faq.tsx`, `detail/property-specifications-section.tsx`, `discovery-sections.tsx`, `media/property-floor-plan-viewer.tsx`, `media/property-photo-lightbox.tsx`, `media/property-video-and-tour.tsx`, `price-display.tsx`, `project-card.tsx`, `property-card.tsx`, `property-image-gallery.tsx`, `property-specifications.tsx`, `property-status-badge.tsx`, `seller-cta.tsx`
- **src/components/search** (18): `active-filter-chips.tsx`, `advanced-filter-panel.tsx`, `advanced-search-workspace.tsx`, `area-range-filter.tsx`, `budget-range-filter.tsx`, `filter-group-section.tsx`, `filter-section.tsx`, `hero-search.tsx`, `location-autocomplete.tsx`, `marketplace-location-autocomplete.tsx`, `mobile-search-overlay.tsx`, `property-compare.tsx`, `property-pagination.tsx`, `property-type-selector.tsx`, `saved-searches-control.tsx`, `search-map-view.tsx`, `search-suggestion-row.tsx`, `share-and-recent-search.tsx`
- **src/components/shared** (2): `feature-coming-soon-dialog.tsx`, `feature-locked-screen.tsx`
- **src/components/societies** (2): `society-public-views.tsx`, `society-rollout-locked.tsx`
- **src/components/ui** (12): `alert-dialog.tsx`, `button.tsx`, `card.tsx`, `checkbox.tsx`, `error-state.tsx`, `field.tsx`, `icon-button.tsx`, `pagination.tsx`, `radio-group.tsx`, `searchable-combobox.tsx`, `segmented-control.tsx`, `toast.tsx`
- **src/components/website** (4): `contact-support-views.tsx`, `editorial-blocks-renderer.tsx`, `editorial-hub-views.tsx`, `editorial-primitives.tsx`
- **src/design-system** (1): `styles/index.css`
- **src/lib** (3): `compare/comparison-engine.ts`, `locality/intelligence-engine.ts`, `property/detail-helpers.ts`
- **src/styles** (1): `globals.css`
- **src/validations** (1): `property-detail.ts`

Existing untracked folders were not touched.

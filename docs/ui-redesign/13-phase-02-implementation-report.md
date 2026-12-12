# Property25 Phase 02 implementation report

**12 December 2026 · Implementation verified by build, types, lint and unit tests. Browser acceptance remains pending.**

## Delivered

- Centralized Burgundy Prime `#6B0F29`, Slate Blue `#2F4A64`, Soft Gray `#D5D9DD`, Ivory Creme `#F8F4EA` and Deep Slate `#1E2936`. Tailwind emits the five fixed colors and their HSL channels. The public semantic theme applies to the shell and its body-level overlays. The public viewport and install manifest read Ivory Creme from the same palette. [Brand tokens](../../src/lib/constants/design-tokens.ts) · [Semantic CSS](../../src/styles/globals.css).
- Used Burgundy for search, posting and selection, Slate Blue for secondary actions, and Deep Slate for headings, the footer and selected inverse panels. Replaced the provisional green theme, merlot/gold hero and account treatments, hardcoded navy UI scrims, and decorative blue tints on shared discovery and editorial surfaces. Reused the existing logo assets, listing photographs, third-party marks, map symbology and chart series. Genuine success indicators retain green. [Approved design direction](05-design-direction.md).
- Reused local Inter and Manrope, added fluid type roles and responsive layout primitives, and standardized cards, buttons, fields, comboboxes, menus, dialogs, feedback and motion. The desktop marketplace menu opens from keyboard focus and restores focus on Escape. Primary headings now use foreground ink across public discovery, details, calculators and editorial content. [Design system](11-design-system.md) · [Component inventory](12-component-inventory.md).
- Extended the existing development showcase with brand swatches, type, spacing, elevation and working component states. Production output renders the standard not-found screen for the showcase path. The development preview is available on the local dev server. [Development showcase](http://127.0.0.1:3042/design-system) · [Preview guard](../../src/app/design-system/page.tsx).

## Scope and functional preservation

Phase 02 applies the shared foundation to existing public layouts. The dashboard scopes use their existing compatibility theme. The route build lists the same 570 entries before and after the work, including the signed-out account and posting entry points. The home, navigation, search results and detail templates keep their existing page structures and data sources. The backend services, route handlers and schemas continue to provide the existing contracts.

The automated suite exercised query parameters and filters, result states, detail media, auth and sessions, role and feature locks, enquiry and callback handling, posting and listing payments, and calculators. Live checks with authenticated broker, owner and super admin accounts, CMS-provided content, inventory-backed filters, media permissions and submission flows still need a test environment with suitable fixtures. [Functional preservation checklist](09-functional-preservation-checklist.md).

## Files and dependencies

| Area | Files |
| --- | --- |
| Foundation | Added [design-tokens.ts](../../src/lib/constants/design-tokens.ts) and the [layout primitives](../../src/components/layout/primitives.tsx). Updated [Tailwind](../../tailwind.config.ts), [global styles](../../src/styles/globals.css), the [public layout](../../src/app/(public)/layout.tsx) and the [web manifest](../../src/app/manifest.ts). |
| Components | Added field, accordion, alert, alert dialog, combobox, drawer, media frame, navigation menu, popover, separator, slider, spinner and switch modules under [ui](../../src/components/ui). Updated existing Radix wrappers and public consumers across auth, navigation, search, listing and editorial routes. The file list below includes the color-only heading migrations. |
| Preview and QA | Updated the [showcase guard](../../src/app/design-system/page.tsx), added [showcase content](../../src/app/design-system/showcase.tsx), and added the [design-system test suite](../../tests/design-system.test.tsx) and six [Hercules cases](../../.hercules/cases). Updated the existing footer and manifest assertions to check their approved theme roles. |
| Documentation | Updated [design direction](05-design-direction.md), the [roadmap](08-redesign-roadmap.md), [design-system standards](11-design-system.md) and the [component inventory](12-component-inventory.md). Added this report. The Phase 01 audit and its archived captures remain evidence for the earlier baseline. |

The working tree already contained three direct Radix additions when this task began. Popover `1.3.1` provides positioning and collision handling, Alert Dialog `1.2.1` provides confirmation and cancellation focus, and Slider `1.6.1` provides labelled one- and two-thumb ranges. Their installed manifests declare MIT licensing and React 19 peer support. The temporary Hercules CLI installation is outside the repository. [Package manifest](../../package.json) · [Dependency lock](../../package-lock.json) · [Reference and license review](12-component-inventory.md#dependencies-and-references).

## Verification

| Check | Starting point | Phase 02 result |
| --- | --- | --- |
| Production build | Next.js 15.5.29 compiled on the initial local Node 20 runtime. | `npm run build` passed on Node 22.24.0. The compiled CSS contains each exact hex value. The generated production showcase output is the not-found screen. |
| Type checking | Passed. | `npm run typecheck` passed. |
| Lint | Two bare internal links in the provisional design-system test violated the Next.js rule. | `npm run lint` passed after switching the test to `next/link`. |
| Vitest | 719 passed and 3 skipped across 95 files. | 721 passed and 3 skipped across 95 files. The same three Atlas migration checks require an explicitly selected Atlas fixture database. |
| Contrast and focus | Provisional green token checks existed. | The palette and 24 solid-color comparisons pass, alongside a regression test for keyboard focus return in marketplace navigation. Interface contrast on images, complete keyboard flows and assistive technology checks remain browser work. [WCAG 2.2](https://www.w3.org/TR/WCAG22/). |
| Route and bundle output | 570 routes. The build listed 223 kB for home, 229 kB for search, 257 kB for properties and 205 kB for property details. | The same route set and reported First Load JS values appear in the final build. Login is 167 kB and posting is 234 kB in both builds. These are build sizes. |
| Source integrity | Existing work in progress and archived evidence in the working tree. | `git diff --check` passed and source checks resolved remaining old colors to the compatibility scope, preserved assets, third-party marks and data visualization. |

LCP, INP and CLS await field or lab measurement. The targets are 2.5 s LCP, 200 ms INP and 0.1 CLS, measured at field p75 where practical. [Core Web Vitals](https://web.dev/articles/vitals).

## Responsive and browser verification

The repo’s [Hercules skill](../../.agents/skills/hercules-test/SKILL.md) requires a ready model for browser runs. The MCP tool was unavailable in this session and the isolated Hercules 2.0.3 CLI could not reach Ollama at `127.0.0.1:11434`. All six case files validated against the Hercules schema. Planning and browser execution are blocked at model readiness. Run `/tmp/property25-hercules.ydEIMv/bin/hercules doctor` from the project directory after starting Ollama and follow the reported fixes. [Hercules CLI setup](https://github.com/test-zeus-ai/testzeus-hercules/blob/main/docs/guide/getting-started.md).

| Width | Prepared coverage | Browser status |
| ---: | --- | --- |
| 360 px | Home search sheet, Escape and focus return, plus showcase reflow. [Mobile search](../../.hercules/cases/design-system-mobile-search.json). | Pending |
| 390 px | Sign-in and password control, reduced-motion dialog, drawer and toast. [Auth](../../.hercules/cases/design-system-auth-entry.json) · [Overlays](../../.hercules/cases/design-system-overlays.json). | Pending |
| 768 px | Responsive card grid, tabs and dropdown placement. [Responsive case](../../.hercules/cases/design-system-responsive.json). | Pending |
| 1,024 px | Guest posting entry in multi-role mode, account handoff, and component reflow. [Posting](../../.hercules/cases/design-system-posting-entry.json). | Pending |
| 1,280 px | Laptop gutters, controls and card alignment. [Responsive case](../../.hercules/cases/design-system-responsive.json). | Pending |
| 1,440 px | Keyboard location selection and results navigation, plus wide container reflow. [Search](../../.hercules/cases/design-system-search-entry.json). | Pending |
| 1,920 px | Container width cap, alignment and showcase clipping. [Responsive case](../../.hercules/cases/design-system-responsive.json). | Pending |

The test dev server uses multi-role mode and a loopback database address. Data-backed acceptance requires local fixtures. The existing [account access](../../.hercules/cases/account-access.json), [admin access](../../.hercules/cases/admin-access.json), [property detail](../../.hercules/cases/property-detail.json) and [EMI](../../.hercules/cases/emi-calculator.json) cases supply further route coverage. Browser console and automated browser accessibility findings are pending.

Before captures are available for the [360 px homepage](screenshots/local/home-360-fold.jpg), [390 px login](screenshots/local/login-390-fold.jpg), [1,440 px buy search](screenshots/local/search-buy-1440-fold.jpg) and [1,920 px homepage](screenshots/local/home-1920-fold.jpg). After captures await browser runs.

## Phase 03 readiness

The approved tokens, primitives and component inventory are ready for reuse. Browser acceptance for Phase 02 is still gated by Hercules and appropriate test fixtures. The [roadmap](08-redesign-roadmap.md) defines the next navigation and search-entry phase.

<details>
<summary>Source and QA file list</summary>

New files in the working tree

```text
.hercules/cases/design-system-auth-entry.json
.hercules/cases/design-system-mobile-search.json
.hercules/cases/design-system-overlays.json
.hercules/cases/design-system-posting-entry.json
.hercules/cases/design-system-responsive.json
.hercules/cases/design-system-search-entry.json
src/app/design-system/showcase.tsx
src/components/layout/primitives.tsx
src/components/ui/accordion.tsx
src/components/ui/alert-dialog.tsx
src/components/ui/alert.tsx
src/components/ui/combobox.tsx
src/components/ui/drawer.tsx
src/components/ui/field.tsx
src/components/ui/media-frame.tsx
src/components/ui/navigation-menu.tsx
src/components/ui/popover.tsx
src/components/ui/separator.tsx
src/components/ui/slider.tsx
src/components/ui/spinner.tsx
src/components/ui/switch.tsx
src/lib/constants/design-tokens.ts
tests/design-system.test.tsx
```

Modified tracked files

```text
package-lock.json
package.json
src/app/(public)/broker/login/page.tsx
src/app/(public)/broker/onboarding/page.tsx
src/app/(public)/categories/[categorySlug]/not-found.tsx
src/app/(public)/categories/[categorySlug]/page.tsx
src/app/(public)/categories/page.tsx
src/app/(public)/cities/[citySlug]/[localitySlug]/error.tsx
src/app/(public)/cities/[citySlug]/[localitySlug]/not-found.tsx
src/app/(public)/cities/[citySlug]/not-found.tsx
src/app/(public)/cities/[citySlug]/page.tsx
src/app/(public)/cities/page.tsx
src/app/(public)/compare/error.tsx
src/app/(public)/developers/[slug]/not-found.tsx
src/app/(public)/developers/[slug]/page.tsx
src/app/(public)/developers/page.tsx
src/app/(public)/layout.tsx
src/app/(public)/localities/compare/error.tsx
src/app/(public)/post-property/page.tsx
src/app/(public)/projects/[slug]/error.tsx
src/app/(public)/projects/[slug]/not-found.tsx
src/app/(public)/projects/error.tsx
src/app/(public)/projects/page.tsx
src/app/(public)/search/page.tsx
src/app/design-system/page.tsx
src/app/manifest.ts
src/components/auth/auth-flow-form.tsx
src/components/auth/auth-screen.tsx
src/components/auth/broker-application-form.tsx
src/components/auth/phone-completion.tsx
src/components/brand/architectural-primitives.tsx
src/components/calculators/affordability-and-downpayment-clients.tsx
src/components/calculators/area-and-yield-clients.tsx
src/components/calculators/calculator-primitives.tsx
src/components/calculators/emi-calculator-client.tsx
src/components/calculators/home-loan-comparison-client.tsx
src/components/calculators/stamp-duty-and-buying-cost-clients.tsx
src/components/calculators/tools-hub-client.tsx
src/components/compare/add-replace-property-modal.tsx
src/components/compare/compare-location-map.tsx
src/components/compare/compare-workspace.tsx
src/components/discovery/category-and-browse-ui.tsx
src/components/discovery/city-discovery-ui.tsx
src/components/discovery/discovery-primitives.tsx
src/components/discovery/location-explorer.tsx
src/components/discovery/project-and-developer-ui.tsx
src/components/home/curated-properties-explorer.tsx
src/components/home/featured-property-spotlight.tsx
src/components/home/hero-section.tsx
src/components/home/home-search-experience.tsx
src/components/home/homepage-sections.tsx
src/components/home/residential-commercial-section.tsx
src/components/layout/site-footer.tsx
src/components/locality/locality-compare-workspace.tsx
src/components/locality/locality-connectivity-and-pois.tsx
src/components/locality/locality-intelligence-client.tsx
src/components/locality/locality-interactive-map.tsx
src/components/locality/locality-market-insights.tsx
src/components/navigation/account-menu.tsx
src/components/navigation/city-selector.tsx
src/components/navigation/mega-menu.tsx
src/components/navigation/responsive-navigation.tsx
src/components/projects/project-compare-ready.tsx
src/components/projects/project-configurations-and-plans.tsx
src/components/projects/project-contact-panel.tsx
src/components/projects/project-detail-client.tsx
src/components/projects/project-trust-sections.tsx
src/components/projects/projects-directory-workspace.tsx
src/components/property/category-discovery-browser.tsx
src/components/property/detail/property-advertiser-sidebar.tsx
src/components/property/detail/property-contact-modal.tsx
src/components/property/detail/property-detail-hero.tsx
src/components/property/detail/property-detail-view.tsx
src/components/property/detail/property-highlights-and-overview.tsx
src/components/property/detail/property-location-section.tsx
src/components/property/detail/property-media-showcase.tsx
src/components/property/detail/property-price-area-breakdown.tsx
src/components/property/detail/property-related-and-faq.tsx
src/components/property/detail/property-specifications-section.tsx
src/components/property/discovery-sections.tsx
src/components/property/project-card.tsx
src/components/property/property-card.tsx
src/components/search/advanced-search-workspace.tsx
src/components/search/location-autocomplete.tsx
src/components/search/property-compare.tsx
src/components/search/search-map-view.tsx
src/components/search/share-and-recent-search.tsx
src/components/shared/marketplace-media.tsx
src/components/shared/section-heading.tsx
src/components/ui/badge.tsx
src/components/ui/button.tsx
src/components/ui/card.tsx
src/components/ui/dialog.tsx
src/components/ui/dropdown-menu.tsx
src/components/ui/input.tsx
src/components/ui/pagination.tsx
src/components/ui/select.tsx
src/components/ui/sheet.tsx
src/components/ui/skeleton.tsx
src/components/ui/tabs.tsx
src/components/ui/toast.tsx
src/components/ui/tooltip.tsx
src/components/website/contact-support-views.tsx
src/components/website/editorial-blocks-renderer.tsx
src/components/website/editorial-hub-views.tsx
src/components/website/editorial-primitives.tsx
src/styles/globals.css
tailwind.config.ts
tests/stability-favicon-search.test.tsx
tests/ui05-editorial-and-footer.test.tsx
```

</details>

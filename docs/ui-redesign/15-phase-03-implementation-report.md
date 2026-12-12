# Property25 Phase 03 implementation report

**12 December 2026 · Public navigation implemented. Browser acceptance remains pending.**

## Delivered

- Redesigned the sticky public header around five discovery groups. Buy, Rent, Commercial and New Projects have direct links and detailed menus. Explore collects locations, calculators, resources, help and published CMS links. Desktop and mobile consume the same route definitions. [Navigation architecture](14-navigation-architecture.md).
- Made the seller action visible in the phone, tablet and desktop header. One responsive city dialog retains existing city search, recent selections, region data and user-initiated location detection. The selected market carries into applicable destinations while preserving search filters and explicit CMS city parameters.
- Added the left navigation drawer with expandable categories, account and support actions, internal scroll and a safe-area posting footer. The drawer keeps the bottom of property pages available for existing contact and comparison controls.
- Reworked public account and saved-list entry points. The account menu uses the existing authorization and destination resolver. Saved properties use the existing API and show real listing links and unavailable states. Public notifications use the existing notification feed with a collision-aware popover.
- Used the Phase 02 palette, typography, widths and layer tokens. The existing brand assets, page templates and dashboard layout continue to supply the rest of the interface.

## Implementation files

| Area | Files |
| --- | --- |
| Added navigation source | [public-navigation.ts](../../src/lib/constants/public-navigation.ts), [mobile-navigation-drawer.tsx](../../src/components/navigation/mobile-navigation-drawer.tsx), [public-account-navigation.tsx](../../src/components/navigation/public-account-navigation.tsx), [saved-properties-control.tsx](../../src/components/navigation/saved-properties-control.tsx) |
| Updated public header | [site-header.tsx](../../src/components/layout/site-header.tsx), [responsive-navigation.tsx](../../src/components/navigation/responsive-navigation.tsx), [mega-menu.tsx](../../src/components/navigation/mega-menu.tsx), [city-selector.tsx](../../src/components/navigation/city-selector.tsx) |
| Account and layer integration | [Public layout](<../../src/app/(public)/layout.tsx>), [global notification bell](../../src/components/notifications/global-notification-bell.tsx), [global styles](../../src/styles/globals.css) |
| Sticky offset integration | [Advanced search](../../src/components/search/advanced-search-workspace.tsx), [compare](../../src/components/compare/compare-workspace.tsx), [locality](../../src/components/locality/locality-intelligence-client.tsx), [projects](../../src/components/projects/project-trust-sections.tsx), [listing detail](../../src/components/property/detail/property-detail-view.tsx), [listing sidebar](../../src/components/property/detail/property-advertiser-sidebar.tsx) |
| QA and documentation | Added six `public-navigation-*.json` cases under [.hercules/cases](../../.hercules/cases). Updated [navigation tests](../../tests/navigation.test.tsx) and related tests in `design-system`, `pan-india-locations`, `public-launch-mode`, `ui01-homepage-redesign` and `ui16-mobile-responsiveness`. Added the [architecture](14-navigation-architecture.md) and this report. |

**Dependencies added in Phase 03** · None. The implementation reuses `Container`, `BrandIdentity`, `Button`, `Input`, `Sheet`, `Dialog`, `Popover`, Lucide and the existing `SignOutButton`. The new notification popover sits in the public navigation module so the shared notification bell can keep its dashboard presentation and avoid bringing public overlay code into private bundles.

## Verification

| Check | Baseline | Phase 03 |
| --- | --- | --- |
| Production build and app routes | Phase 02 Node 22 build passed with 570 route entries. | Node 22 production build passed with the same 570 route entries. |
| First Load JS | Home 223 kB, search 229 kB, properties 257 kB, admin 161 kB and owner dashboard 133 kB. | Home 223 kB, search 229 kB, properties 258 kB, admin 161 kB and owner dashboard 133 kB. Next.js build figures. |
| Type checking and lint | Both passed. | `npm run typecheck` and `npm run lint` passed. |
| Vitest | 721 passed and 3 skipped across 95 files. | 724 passed and 3 skipped across 95 files. The same three Atlas migration cases require an explicitly selected fixture database. |
| Menu destination audit | CMS and hardcoded menus had separate route assembly. | 52 unique default menu targets resolve to public page modules or seeded CMS destinations. Legacy and advanced search parameters validate with city scope. |
| Targeted regressions | Phase 02 covered base contrast and Escape behavior. | Tests cover desktop disclosure switching and outside dismissal, focus return on Escape, mobile destination parity, supported filters, CMS visibility and overrides, account entry points and real saved-list responses. |

The repository suite exercises existing search and account logic, feature and role gates, saved-property access and posting. The production stylesheet contains all three header heights, the shared sticky offset and horizontal safe-area padding. Manual browser behavior for real role sessions, data-backed results, browser zoom, console errors and overlay stacking remains pending.

## Browser cases and responsive coverage

Hercules 2.0.3 was available through the CLI. Its readiness check could not reach Ollama at `127.0.0.1:11434`. The [Hercules skill](../../.agents/skills/hercules-test/SKILL.md) requires a ready model before browser execution. All six case files validate against the Hercules schema. Start or configure Ollama and run `/tmp/property25-hercules.ydEIMv/bin/hercules doctor` from the project directory to clear the model blocker.

| Width | Planned acceptance | Result |
| ---: | --- | --- |
| 320 px | Header fit, reduced motion, drawer routes, closing after navigation and posting. [Mobile](../../.hercules/cases/public-navigation-mobile.json). | Pending |
| 360, 390 and 430 px | Logo, shortened seller label, city and search controls, touch targets and clipping. [Responsive](../../.hercules/cases/public-navigation-responsive.json). | Pending |
| 768 and 1,024 px | Compact layout at tablet widths, city dialog focus and intact rental filters. [Responsive](../../.hercules/cases/public-navigation-responsive.json) · [City](../../.hercules/cases/public-navigation-city.json). | Pending |
| 1,280, 1,440 and 1,920 px | Desktop alignment, open panel positioning, Escape, active states, sticky header and browser accessibility. [Desktop](../../.hercules/cases/public-navigation-desktop.json) · [Responsive](../../.hercules/cases/public-navigation-responsive.json). | Pending |
| 1,440 px in multi-role mode | Guest sign-in and registration entry points, homepage logo, plus viewer saved listings and sign-out. [Guest account](../../.hercules/cases/public-navigation-guest-account.json) · [Viewer account](../../.hercules/cases/public-navigation-viewer-account.json). | Pending |

The local dev preview uses multi-role mode and a loopback database address. The viewer case requires an eligible local account, active saved-property feature flags and its three `PROPERTY25_QA_VIEWER_*` environment inputs. Signed-in broker, owner and admin journeys require corresponding test accounts. [Local preview](http://127.0.0.1:3042) · [Functional preservation checklist](09-functional-preservation-checklist.md).

## Screenshots and remaining scope

Archived before views show the former phone header with posting inside the drawer, the tablet breakpoint, and the seven-item desktop row. New desktop and mobile captures, the Buy, Rent and Commercial menus, city and account panels and the sticky scrolled state await Hercules. [Phone before](screenshots/deployed/home-390-fold.jpg) · [Tablet before](screenshots/deployed/home-1024-fold.jpg) · [Desktop before](screenshots/local/home-1440-fold.jpg).

The implemented shortcuts correspond to supported public routes. A resale-only filter, family and bachelor preferences, a standalone public saved-search destination, language switching and a broad broker directory need an existing public route or filter contract before they can enter the header. Feature-gated destinations can be supplied through published navigation when their rollout permits them. [Omission details](14-navigation-architecture.md#accessibility-and-references).

## Phase 04 readiness

The public shell and route configuration are ready to support later page work. Phase 03 acceptance still requires browser coverage at the specified widths, the requested screenshots, browser accessibility evidence and fixture-backed role checks. [Redesign roadmap](08-redesign-roadmap.md).

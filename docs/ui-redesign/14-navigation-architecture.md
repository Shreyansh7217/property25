# Property25 public navigation architecture

## Starting point

The public layout loaded published CMS navigation, brand settings, city data and the current actor. `SiteHeader` held a 68 px sticky row with a translucent surface and scroll shadow. `ResponsiveNavigation` rendered seven desktop items at 1,280 px and a compact header below it. The phone and desktop location controls mounted separate instances of `CitySelector`. Search and posting kept their existing URL and authorization contracts. [Codebase audit](01-codebase-audit.md) · [Route inventory](02-route-inventory.md) · [Phase 02 implementation](13-phase-02-implementation-report.md).

| Existing entry | Where it lived | Phase 03 position |
| --- | --- | --- |
| Property25 logo and `/` | Shared header and mobile drawer brand mark | Header home link and drawer home link |
| All India and city scope | Separate global and mobile city triggers | One responsive city dialog, with a current-city summary in the drawer |
| Buy and Rent | Desktop links and hover panels, flat mobile links | Primary links and explicit disclosures on desktop and mobile |
| Commercial and New Projects | Primary links to `/search?intent=commercial` and `/search?intent=projects` | Primary links with groups for supported types and project states |
| PG / Co-living and Plots / Land | Two primary links and flat mobile links | Rent and Buy respectively, with their original search intents |
| Property Services and calculators | Desktop hover menu and mobile resource links | Explore groups for locations, calculators, guides and support. Existing `/#property-services` remains a menu link. |
| Cities, Compare, About and Contact | Mostly mobile quick links and footer | Explore groups plus a short resource list in the drawer |
| Search | Mobile icon, with selected city when present | Header search icon on compact screens and the same scoped link in the drawer |
| Login, Register, account and admin console | Desktop action group or at the end of the drawer | Account controls share server-resolved destinations and release mode |
| Saved listing actions and lists | Listing save API and a gated buyer dashboard screen | Header access for eligible accounts through the existing saved-properties API |
| Post Property or List Your Property | Desktop and tablet CTA, phone drawer | Burgundy CTA in the header and drawer at every width |
| Notifications | Multiple breakpoint-specific bell instances | Existing notification service and unread counts in the public action area |

The pre-existing desktop mega menus could overlap because each item owned hover state. Their panels anchored to individual items, so the panel could extend past the available viewport. Link matching relied on the legacy `/search` intent and missed relevant advanced search and directory routes. Selecting a city could replace a published CMS link’s other query parameters. Tablet and phone controls differed, and the old compact row hid the posting CTA on phones. The buyer layout redirects viewer roles to discovery, so linking their heart action to `/dashboard/buyer/saved-properties` would fail to open their saved list. [Earlier visual audit](04-ui-ux-audit.md) · [Functional preservation checklist](09-functional-preservation-checklist.md).

## Hierarchy and route contracts

| Primary entry | Direct destination | Disclosed groups |
| --- | --- | --- |
| Buy | `/search?intent=buy` | Apartments, houses, builder floors, villas and plots use `propertyType`. Ready-to-move and under-construction links use `status`. New residential projects open `/projects`. |
| Rent | `/search?intent=rent` | Rental homes retain the rental intent and existing type values. Furnishing uses `furnishing` on `/properties?purpose=rent&category=residential`. PG uses `/search?intent=pg`. Commercial rentals use the advanced search `purpose=rent` and `category=commercial` filters. |
| Commercial | `/search?intent=commercial` | Legacy type filters handle offices, retail, warehouses and coworking. Showrooms, industrial properties and commercial land use supported advanced taxonomy slugs. Transactions use `purpose=buy`, `rent` or `lease` with `category=commercial` on `/properties`. |
| New Projects | `/search?intent=projects` | New launches and construction stages use `status` on `/projects`. The directory remains accessible through `/projects` and developer discovery through `/developers`. |
| Explore | Disclosure | `/cities`, `/categories`, `/compare`, `/resources`, the existing calculators, `/#property-services`, guides, blog, FAQ, help, contact and eligible published CMS links. |

`getMarketplaceNavigation` groups the existing published header links and fallback configuration. Published primary order, labels and destinations carry through, with Explore at the end. Extra published links live under Explore and targeted published exclusions remove the corresponding menu shortcuts. Private entry points come from the account context. The default Property Services label becomes Explore while keeping the original homepage anchor as a destination. City scoping adds `city` to supported search and project links while preserving query filters and a city authored directly into a CMS link. [Navigation configuration](../../src/lib/constants/public-navigation.ts) · [Legacy search parser](../../src/validations/search.ts) · [Advanced search parser](../../src/validations/search-config.ts) · [Taxonomy](../../src/modules/taxonomy/seed-data.ts).

## Components and interaction

| Component | Responsibility |
| --- | --- |
| [SiteHeader](../../src/components/layout/site-header.tsx) | Sticky white shell, shared wide container, stable Suspense fallback and a subtle scroll shadow. |
| [ResponsiveNavigation](../../src/components/navigation/responsive-navigation.tsx) | One URL-scoped city, published configuration, account context, posting CTA and responsive arrangement. |
| [DesktopNavigation and MarketplaceMenu](../../src/components/navigation/mega-menu.tsx) | Shared link groups and one open desktop disclosure. Direct links navigate; adjacent buttons open their groups. Explore opens its own group. A 160 ms mouse delay and a 180 ms pointer departure delay keep movement between trigger and panel usable. Header-centred panels have bounded width and a scrollable vertical region. |
| [MobileNavigationDrawer](../../src/components/navigation/mobile-navigation-drawer.tsx) | Left sheet with a searchable discovery entry, the same grouped links, account and help actions, a fixed posting footer, safe areas and internal scroll. Expanding one category collapses the previous category. |
| [CitySelector](../../src/components/navigation/city-selector.tsx) | Focused city search inside one responsive dialog. Region browsing, alias matching, recent picks, All India, state filters and user-initiated geolocation keep their existing sources and behavior. |
| [Public account controls](../../src/components/navigation/public-account-navigation.tsx) and [saved properties](../../src/components/navigation/saved-properties-control.tsx) | Account popover, drawer actions, saved listing links and the existing sign-out control. |

The row is 64 px on phones, 72 px from 640 px and 76 px from 1,280 px, before the border and safe inset. From 1,280 px the primary links fit in one desktop row. Compact widths use a named menu trigger, search and posting action. A city icon represents the selector at narrow phone widths, and its accessible description reports the current location. On the smallest phones the approved monogram keeps the home link compact. Tablet and phone drawers carry secondary and saved actions when the header runs out of space. Sticky search filters, comparison, locality, project and detail offsets read the same header offset. [Global styles](../../src/styles/globals.css) · [Phase 02 design system](11-design-system.md).

The header uses white for the main surface, Deep Slate for links, Slate Blue for supporting icons, Soft Gray for separators and Burgundy Prime for the posting action and current section. Ivory Creme is used for useful tool links inside selected menus. There is one sticky row. Existing phone contact and comparison bars occupy the bottom area, so the drawer provides the additional navigation space.

## Account and release modes

- Multi-role guests see Login and Register in the Account popover and drawer. The existing `getAccountDestination` output determines authenticated account links. Owner and broker workspaces receive their relevant dashboard and follow-up links. Viewers receive property discovery or the profile-completion action. Restricted and account-review destinations retain their existing handoff.
- Public-launch mode exposes the Admin Console to its authorized actor and keeps the public listing request under **List Your Property**. The multi-role CTA uses **Post Property**. Both go through `/post-property`, where the existing eligibility checks apply.
- Eligible signed-in accounts read saved properties from `/api/account/saved-properties` on open. The list displays published property links and the service’s safe unavailable statuses. Counts come from the API. Feature and launch gates follow the existing saved-properties service. Account sign-out uses the existing logout action.
- The public notification bell uses the existing notification feed, unread counts and mark-read behavior. Dashboard center links appear only when the account has a dashboard destination. Guest, viewer and admin alternatives use their existing Account destinations. [Account destination](../../src/modules/auth/destination.ts) · [Saved properties service](../../src/modules/properties/saved-property-service.ts) · [Public layout](<../../src/app/(public)/layout.tsx>).

## Accessibility and references

The desktop menus use navigation links, native disclosure buttons and `aria-expanded`. Enter and Space activate a focused disclosure. Escape closes its panel and restores focus within the navigation. Outside interaction, navigation and breakpoint changes dismiss the open panel. Current routes have semantic current state and a visible indicator. Mobile sheets and city and saved dialogs use Radix focus management, Escape handling and scroll locking. Focus indicators and motion follow Phase 02 tokens. [WAI-ARIA disclosure navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/) · [Radix accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

Housing, Magicbricks and the 99acres publisher description informed the category hierarchy. NoBroker’s accessible rent pages showed the value of visible location and owner paths. Compass and Airbnb informed compact brand and utility placement. Property Finder and Bayut informed the separation of transaction types, projects and support. Square Yards, PropTiger, CommonFloor, 1acre, Zillow and Rightmove offered additional examples of discovery and tools. The 99acres website and the linked Property25 deployment were inaccessible to the web reader. [Housing](https://housing.com/) · [Magicbricks](https://www.magicbricks.com/) · [99acres app](https://play.google.com/store/apps/details?id=com.nnacres.app) · [NoBroker](https://www.nobroker.in/real-estate-in-india?type=rent) · [Compass](https://www.compass.com/) · [Airbnb](https://www.airbnb.com/) · [Property Finder](https://www.propertyfinder.ae/) · [Bayut](https://www.bayut.com/) · [Phase 01 research](03-competitor-research.md).

Shadcn and Radix references covered Navigation Menu, Dropdown Menu, Sheet, Dialog, Command, Combobox, Popover, Accordion, Avatar and Button. This implementation uses the project’s source-owned wrappers, semantic links and CSS transitions on React 19 and Tailwind 3. 21st.dev, Aceternity and Coss UI provided layout references. Animate UI, React Bits and the Motion Primitives repository provided motion examples. Radix uses the MIT license. [Shadcn components](https://ui.shadcn.com/docs/components) · [Radix license](https://github.com/radix-ui/primitives/blob/main/LICENSE) · [21st.dev](https://21st.dev/) · [Aceternity navigation](https://ui.aceternity.com/components/resizable-navbar) · [Coss UI](https://coss.com/ui) · [Animate UI](https://animate-ui.com/) · [React Bits](https://reactbits.dev/) · [Motion Primitives](https://github.com/ibelick/motion-primitives).

The current navigation omits family or bachelor filters, a resale-only shortcut and a standalone public saved-search destination because the required public filter or destination contracts are absent. Broker onboarding remains accessible through its existing account and posting handoffs. Society discovery and modules with feature-dependent availability can enter the published CMS menu when enabled.

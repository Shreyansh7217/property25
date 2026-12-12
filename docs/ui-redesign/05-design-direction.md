# Property25 design direction

Phase 02 establishes Property25’s approved identity for public discovery, accounts and listing entry points. The product uses warm, readable surfaces, restrained architectural photography and predictable controls across residential, commercial, rental and land journeys. The existing monogram, wordmark and CMS logo choices carry forward. [Phase 01 technical audit](01-codebase-audit.md) · [Phase 01 UI audit](04-ui-ux-audit.md).

## Approved brand palette

| Color | Value | Guidance | Product role |
| --- | --- | ---: | --- |
| Burgundy Prime | `#6B0F29` | 40% | Primary actions, search, posting, selected states and important links. |
| Slate Blue | `#2F4A64` | 25% | Secondary actions, supporting navigation, icons and information. |
| Soft Gray | `#D5D9DD` | 15% | Borders, dividers, skeletons and disabled surfaces. |
| Ivory Creme | `#F8F4EA` | 15% | Warm canvas and light text on inverse surfaces. |
| Deep Slate | `#1E2936` | 5% | Headings, body text, footer and selected dark sections. |

The proportions guide brand emphasis across the product. On individual pages, use white for cards, fields and results surfaces, Ivory Creme for canvas, and Deep Slate for information hierarchy. Keep Burgundy concentrated on actions and selection. Use crisp borders, limited depth and a neutral scrim where text overlays photography. Reserve status colors for actual states. [Design tokens](11-design-system.md).

## Superseded Phase 01 proposals

| Earlier direction | Historical finding carried forward |
| --- | --- |
| Architectural Green | Natural photography suits the marketplace. Reserve green feedback for successful or available states. |
| Modern Corporate and navy-only treatments | Strong typographic hierarchy supports dense forms, lists and tables. |
| Contemporary Warm and the noir, merlot and gold treatments | Warm canvas colors suit both everyday and premium inventory. Distinguish listing metadata from calls to action. |
| Earlier orange and blue action accents | Use one consistent hierarchy for search, posting, secondary actions and status feedback. |

The approved palette supersedes these directions. The research, route inventory, screenshots and functional constraints are historical evidence for the phased redesign. [Route inventory](02-route-inventory.md) · [Functional preservation checklist](09-functional-preservation-checklist.md).

## Visual and interaction decisions

- Keep the existing self-hosted Manrope and Inter. Use Manrope for titles and Inter for controls, reading and tabular financial figures. Display lakh, crore and rupee amounts with the existing shared formatter. Distinguish rent, deposit and area basis through labels and data.
- Keep responsive content within the shared 1,280 px standard, 1,440 px wide and 768 px reading widths. Increase gutters from 16 px to 48 px with the viewport. Keep forms and discovery controls usable at narrow widths.
- Give forms persistent labels, useful validation text and visible focus. Keep search, region selection, disclosure, account and posting states recognizable across pointer and keyboard use. Keep progress visible in the existing context.
- Preserve listing photos, image entitlement and CMS media. Reserve 4:3 for the shared property media frame, 16:9 for editorial frames and 1:1 for avatars. Match the ratio to the eventual content in loading and failure states.
- Keep Phase 02 focused on tokens and shared components. The information architecture and universal card below describe subsequent phase work. [Redesign roadmap](08-redesign-roadmap.md) · [Component inventory](12-component-inventory.md).

## Product references

Housing and Magicbricks demonstrate clear property-type and location entry points. The 99acres app reference supports retaining rich property dimensions and filters. NoBroker’s indexed results show direct locality and landmark discovery. [Housing](https://housing.com/) · [Magicbricks](https://www.magicbricks.com/) · [99acres by Info Edge](https://play.google.com/store/apps/details?hl=en_US&id=com.nnacres.app) · [NoBroker rent discovery](https://www.nobroker.in/real-estate-in-india?type=rent).

Airbnb separates search inputs by task and presents media prominently. Compass ties architectural imagery to a short set of property intents. Zillow, Property Finder and Bayut pair visible discovery entry points with structured search, projects and practical tools. These patterns informed hierarchy and interaction in Property25’s own layout. [Airbnb](https://www.airbnb.com/) · [Compass](https://www.compass.com/) · [Zillow](https://www.zillow.com/) · [Property Finder](https://www.propertyfinder.ae/) · [Bayut](https://www.bayut.com/).

## Public information architecture

| Order | Recommended experience | Data readiness |
| ---: | --- | --- |
| 1 | Header with city scope, Buy, Rent, New Projects, Commercial, relevant browse menu and one visible seller action. Account access sits in its own group with the existing mode context. | CMS header, route links, audience and launch policy exist. Reconcile fixed, CMS and fallback entries. |
| 2 | Homepage search with intent and location. Optional budget/type chips open a filter surface. Keep PG and plots reachable on mobile. | The existing hero, autocomplete, taxonomy and results routes support this. Consistency and filter parity need regression coverage. |
| 3 | One live curated listing group, with recent or featured views from published data. | Home already receives featured and recent inventory and deduplicates by ID. Condition spotlight on a distinct approved story and image. |
| 4 | Browse categories and locations. Show city lists, locality context and inventory entry points. | Existing city and locality catalog and listing counts. Use “trending” only with approved and defined activity evidence. |
| 5 | New residential projects, shown when published project feed has suitable cards. Commercial opportunities can use an existing category entry. | Existing project feed and asset-type taxonomy. Feature states and real inventory determine visibility. |
| 6 | Seller onboarding, trust explanations, calculators and support. Footer groups policy, help, company and investment/research links around actual destination availability. | Posting route, resources, editorial CMS and help already exist. Verify published policy copy and advertiser status explanations. |
| Later | Personal recommendations, promoted broker/builder discovery, proactive alerts and richer market or map context. | Personal recommendations and a standalone broker directory need approved scope and data. Builder directory, saved searches and mapped inventory already have code. Verify exposure, data quality and provider capabilities first. |

## Universal property card

Extend `PropertyCard` and its typed view data. Keep `ProjectSummary` as a project model and share presentational slots with project cards. A society or developer card carries its own entity identity. [Existing property card](../../src/components/property/property-card.tsx), [public view types](../../src/types/index.ts).

| Slot | Required behavior |
| --- | --- |
| Image | Stable 4:3 grid or 3:2 landscape with responsive `sizes`. Show an accurate property image when permitted. Separate restricted, missing and loading states. Add an image count when meaningful. |
| Decision facts | Price with currency/period, linked title, locality and city, followed by up to four relevant specs. Residential selects BHK, area basis and availability. Rental prioritizes monthly rent, furnishing and availability, with deposit when available. Commercial uses subtype, floor/usable area and transaction terms where provided. Land uses plot area and relevant frontage/access if defined. Project cards use indicative range, configurations and possession. |
| Trust and attribution | Show seller role and approved display name where available. Keep review/verification, promotion and RERA distinct. Source real status from DTOs and leave unavailable fields out or show a meaningful fallback. |
| Actions | Expect one primary link or contact action per context and stable placement of favourite, compare and share. Wire icons to actual account, event and callbacks. Confirmed state survives reload when the product supports persistence. |
| Variants | Grid uses image then content. List uses a fixed image column and clear action rail. Compact shows image, price, title and locality. Mobile stacks real content and avoids truncated area basis. Featured is the same hierarchy with editorial emphasis. Saved cards retain access, state and removal controls. |

Use fixtures for unavailable pricing, a long title, missing media, multiple categories, disabled features and recently unavailable listings. A screen reader should encounter a unique detail link with neighboring actions in a clear order. [Quality gates](10-quality-standards.md).

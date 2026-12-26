# Phase 02 — Navigation, mega menus, city selector and mobile header

26 December 2026. Implemented and verified locally. **Not committed and not deployed**: the live site still has the old navigation.

Companion files: [route verification matrix](PHASE_02_ROUTE_VERIFICATION_MATRIX.md) · [responsive test report](PHASE_02_RESPONSIVE_TEST_REPORT.md) · before/after screenshots in [docs/ui-redesign/phase-02-navigation/](docs/ui-redesign/phase-02-navigation/)

## Result

| Check | Result |
|---|---|
| Menu destinations on a fixture database | 157 URLs, 0 failures; 128 result counts matched the database |
| Browser checks at 9 widths (320–1920) | 462 checks, 0 failures |
| City selector, sticky header, hover, reduced motion | 31 of 31 |
| Phase 01 interaction checks | 15 of 15 (same on the pre-Phase-02 build) |
| Automated tests | 1,058 passed, 3 skipped |
| Lint, type check, production build | pass |

**The project's Hercules end-to-end tool was not used.** Its server failed to start (`.mcp.json` points to `/Users/shauryapratapsingh/.local/bin/hercules`, a path on another machine). Browser checks were run with the repository's Playwright instead, so there is no Hercules coverage of this phase.

## Navigation hierarchy

Header: logo · city selector · **Buy · Rent · Commercial · New Projects · Explore** · saved · account · Post Property. Desktop menus show from 1280px; below that a drawer holds the same sections.

| Menu | Columns |
|---|---|
| Buy | Property type · Configuration (1 to 5+ BHK) · Budget (four bands) · Preference (ready, under construction, new launch, owner, all) |
| Rent | Home type · Furnishing · Monthly rent (five bands) · More rentals (owner, commercial, all); PG / Co-living from the published header items |
| Commercial | Commercial spaces · Industrial and land · Buy / Rent / Lease |
| New Projects | Stage (all, new launches, under construction, ready) · Developers, societies, cities |
| Explore | Discover · Property tools · Knowledge · Professionals |

Each result menu also has popular-market shortcuts, the current city, one tool link and "Browse all". The selected city is added to result links.

## What changed

**Menus.** Reorganised as above, with BHK and budget as compact chips. Penthouses, Commercial Buildings, BHK shortcuts, and budget and monthly-rent bands were added. No old destination was dropped; the URLs that changed are under "Behaviour changes".

**City selector.** The choice is now remembered on pages whose address has no city. Recent selections are no longer limited to the first 30 cities. The arrow-key position is now exposed to assistive technology (not tried with a screen reader), and a "Searching…" state replaces a flash of "no results". Location is still requested only when the user asks for it.

**Account and saved.** Guests get Sign In, Create Account, Register as Property Owner, Register as Broker and a saved entry. Signed-in users get profile, saved, enquiries or leads, settings and recent searches, according to role. The saved button shows the real saved count, using the existing saved-properties API.

**Mobile header.** Account button added to the header; the drawer's city label is now a working selector.

## Faults fixed

1. **Unsave on the home page never worked.** It called a delete address that does not exist.
2. **"Buy commercial" and "Lease commercial" listed every commercial listing.** All commercial listings are stored with the old transaction type `COMMERCIAL`, and both filters matched on it. It now counts only for listings with no recorded purpose.
3. **"Delhi NCR" shortcuts did not work.** On the live site it is not in the location directory: `/search` returned 0 homes and `/properties` showed all of India with a warning. The shortcuts now say Delhi.
4. **Menus linked to switched-off pages** (price trends, home-loan assistance), which returned 404. They are hidden while the module is off.
5. **A project page's sticky bar could cover the header menus.**
6. **The header forgot the chosen city** on pages without a city in the address.
7. **Commercial pages opened without a transaction type were headed "Buy …"**, including Coworking, which cannot be bought.
8. Two drawer touch targets under 40px were enlarged.

## Behaviour changes to review

- **Search filtering changed (fault 2).** This is the only change outside the interface. It affects `/properties` and `/api/search/properties`. Listings with no recorded purpose behave as before. The live site currently shows 0 commercial listings, so nothing visible changes there yet.
- **Commercial type links** (offices, shops, warehouses, coworking) now open `/properties` showing sale, rent and lease together. Before, they opened `/search` with only one stored transaction type.
- **"Independent Houses"** no longer also includes builder floors, which have their own entry.
- "Log in" and "Register" are now "Sign In" and "Create Account".
- "New Residential Projects" and "Affordability Calculator" left the Buy menu; both are still in New Projects and Explore.
- **Two existing tests were edited** to match: [tests/navigation.test.tsx](tests/navigation.test.tsx) (the two labels above, the new Office Spaces address, and a more specific text match).

## Files changed in Phase 02

New: `src/lib/navigation/selected-city.ts`, `src/lib/properties/saved-events.ts`, `tests/phase02-navigation.test.tsx`.

| Area | Files |
|---|---|
| Menu data | `src/lib/constants/public-navigation.ts` |
| Header | `src/components/navigation/` — `responsive-navigation`, `mega-menu`, `mobile-navigation-drawer`, `public-account-navigation`, `saved-properties-control`, `city-selector` |
| Layout | `src/app/(public)/layout.tsx` |
| Search | `src/modules/search/query-compiler.ts`, `src/app/(public)/search/page.tsx` ("5+" chip), `src/components/search/advanced-search-workspace.tsx`, `mobile-search-overlay.tsx` |
| Save actions | `curated-properties-explorer.tsx`, `property-detail-hero.tsx`, `property-interaction-context.tsx` |
| Stacking | `src/components/projects/project-trust-sections.tsx` |
| Tests | `tests/navigation.test.tsx` |

The working tree also holds the uncommitted Phase 01 changes.

## Preserved

Routes, database schema, authentication and login redirect rules, dashboard permissions, pricing and checkout, broker offer conditions, published header overrides, and launch and waitlist modes. No libraries were added. The posting button keeps its label and does not claim posting is free.

## Competitor and component references

- **Browser visit during Phase 01:** only NoBroker loaded (intent tabs, a single search row). 99acres, Square Yards, Housing, Magicbricks, Zillow and Redfin refused or rate-limited the automated browser; this was not bypassed.
- **Earlier repository research** ([03-competitor-research.md](docs/ui-redesign/03-competitor-research.md), 11 December, text reader only) supports leading with intent and city, and keeping shortcuts few.
- **Not observed on any competitor:** mega menus, account menus, mobile navigation or sticky behaviour. Those decisions are Property25's own.
- Components are the repository's existing Radix-based ones. The listed component libraries were not consulted or copied.

## Remaining limitations

- There is no "Upcoming" project stage, so no menu item for it.
- Builders cannot self-register; "Builder Directory" and "Verified Developers" are one page.
- "Owner Properties" means listings with no organisation, which could include an individual broker.
- Retail Shops and other type links can miss old listings that have no property type record.
- `/search` result cards have no save button.
- `/properties` with no filters is still headed "Buy Residential" while listing everything.
- The home page's main search does not follow the header's city.
- Viewer (buyer) accounts are not sent to the saved-properties page after login. The guest saved link returns them to their property or results page, or `/properties`, where the header heart opens the list.
- On phones narrower than 420px the city button shows only an icon.
- The timed early-access pop-up can open on top of the menu drawer.
- A React hydration error (#418) appears intermittently on some pages. It also occurs without the Phase 02 changes.
- City entries in the selector are buttons with a pressed state, not a full listbox.

## Phase 03 readiness

The navigation is stable enough to build on. Worth deciding first:

1. Whether to commit and deploy Phases 01 and 02.
2. Whether to add a "Delhi NCR" region to the live location directory.
3. Whether viewers should be able to reach the saved-properties page directly.
4. What heading `/properties` should carry when nothing is filtered.

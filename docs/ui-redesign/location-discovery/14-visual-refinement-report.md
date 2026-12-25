# 14 — Visual Refinement Report (Baseline → Pass 1 → Pass 2 → Final Pass 3)

## Baseline Defects Identified Before Code Changes
Inspected `screenshots/baseline/`:
1. Oversized 2-column tourism banners on `/cities` pushed remaining cities off-screen, while 23 of 36 cards in `"Major Indian Markets"` had blank fallback image boxes and there was no State-Wise Directory (`original-desktop-cities-directory.png`).
2. `CitySearch` lacked district disambiguation for homonyms (`Aurangabad`), lacked Locality suggestions, and lacked matched-text highlighting (`original-desktop-city-search.png`).
3. `/cities/bengaluru` and `/cities/gurugram` displayed `"No active properties"` due to unexpanded city aliases (`Bangalore`/`Gurgaon`).
4. `/cities/noida` had no architectural photo anchor, redundant `"Browse by Intent"` cards duplicating `CityQuickSearch` tabs, unstyled browser select arrows, and `"1 Localities"` grammar bug (`original-desktop-city-noida.png`).
5. `/cities/noida/sector-150-noida` rendered two stacked redundant empty-inventory banners back-to-back (`original-desktop-locality.png`).
6. Mobile `/cities` wrapped a clunky 2-line meta pill and pushed City Search below secondary action buttons (`original-mobile-cities-directory.png`).

## Pass 1 Visual Audit → 3 Fixes Applied
Inspected initial rendered captures of `/cities` and `#state-directory`:
1. **Scrolled State Bleed Behind Sticky Search Header:** Translucent `bg-warm/60` on the State sidebar search box allowed scrolled state names (`Mizoram`) to faintly peek through → switched to opaque `bg-warm` with `shrink-0`.
2. **A–Z Buttons Looked Slightly Pill-Like:** Adjusted `AlphabeticalLocationNavigation` buttons from `rounded-lg` to crisp `rounded-md` (`6px`) architectural index keys.
3. **Strengthened Featured City Photo Scrim:** Deepened photo gradient overlay for white city names over sunlit trees.

## Pass 2 Visual Audit → 3 High-Impact Fixes Applied & Verified in Final Pass 3
Inspected rendered captures of `/cities/bengaluru`, `/cities/noida`, and live search:
1. **Unrecognized Tailwind Token `deep-slate` Dropped Photo Scrims & Left a White Band on City Hero Photo:** `tailwind.config.ts` defines `#1E2936` under `inverse`/`overlay` rather than `deep-slate`. Replaced all `deep-slate` utilities across `CityCard`, `DiscoveryPageHeader`, and `MobileStateSelector` with `inverse`, and aligned the city hero frame to `aspect-[16/9]` matching native `1120×625` photo dimensions. Verified crisp full-bleed framing and >8:1 scrim readability in `desktop-city-bengaluru.png` and `desktop-cities-directory.png`.
2. **Orphaned Desktop Action Button Below `CityQuickSearch`:** Hid the redundant secondary `"Search All in <City>"` button on desktop when `heroImageSrc` is present (`lg:hidden`), tightening the hero and bringing `"Explore Property Types"` right into the first viewport.
3. **Empty Thin Dropdown Sliver While Autocomplete Loaded:** Added an explicit inline spinner + `"Searching supported Indian cities & localities…"` row inside `#explore-city-search-listbox` while remote lookup is in flight.

## Complete Verified Final Screenshot Set (`screenshots/final/`)
- Desktop Directory, State & A–Z: `desktop-cities-directory.png`, `desktop-cities-full.png`, `desktop-state-directory.png`, `desktop-alphabetical-directory.png`
- Desktop Search & Error States: `desktop-city-search-duplicates.png`, `desktop-city-search-locality.png`, `desktop-search-error-state.png`
- Desktop City & Empty States: `desktop-city-bengaluru.png`, `desktop-city-bengaluru-full.png`, `desktop-city-noida.png`, `desktop-city-noida-full.png`, `desktop-city-empty-shimla.png`
- Desktop Locality: `desktop-locality-sector150.png`, `desktop-locality-sector150-full.png`
- Mobile (`390×844`): `mobile-cities-directory.png`, `mobile-state-selector-sheet.png`, `mobile-city-bengaluru.png`, `mobile-locality-sector150.png`

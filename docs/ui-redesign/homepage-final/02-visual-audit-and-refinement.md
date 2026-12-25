# 02 — Visual Audit & Multi-Pass Refinement Log (Phase 10)

## 1. Baseline Whole-Page Weaknesses Identified
Inspecting full-page renders (`baseline/baseline-homepage-desktop-1440.png` and `baseline/baseline-homepage-mobile-390.png`) revealed 6 concrete cross-section defects:
1. **High — 144px Container Alignment Drift:** `SiteHeader`, `HeroSection`, and `SiteFooter` used `Container width="wide"` (`1400px` content-box) while all middle sections used legacy Tailwind `.container` (`1216px` inner width on `1440px`), causing inconsistent left/right page rails.
2. **High — Back-to-Back Featured Listing Duplication:** `DLF The Camellias` appeared as card #1 of `CuratedPropertiesExplorer` and immediately again below in `FeaturedPropertySpotlight`, while the 5-card grid left an empty bottom-right hole at row 2, column 3.
3. **High — React Render Loop Risk:** `CuratedPropertiesExplorer` defaulted `initialSavedIds = []` inside an effect dependency, causing infinite re-renders when callers omitted `initialSavedIds`.
4. **Medium — Mobile Vertical Sprawl:** Supporting Category cards and City skyline cards stacked 1-per-row on `390px` mobile, adding ~950px of vertical scroll, while `.lsf-section-*` applied `56px` mobile vertical padding.
5. **Medium — Orphan 5-Locality Row:** `Explore Active Localities` rendered 5 live localities in a 4-column grid (`4 + 1` orphan on desktop).
6. **Medium — Dead SSR Query:** `src/app/(public)/page.tsx` queried `listPublicEditorialArticles({ pageSize: 4 })` on every request without rendering it.

## 2. Refinement Pass 1 Corrections (`refinement-pass-01/`)
- Unified all 12 homepage sections from `SiteHeader` to `SiteFooter` onto `<Container width="standard">` (`1280px` content rail -> programmatically verified `left: 80px`, `right: 1360px`, `width: 1280px`, **`0px` drift**).
- Sequenced `ExploreByCategorySection` (`surface="warm"`) between `CuratedPropertiesExplorer` (White) and `FeaturedPropertySpotlight` (White), removing back-to-back duplication.
- Added a clean 6th-slot `Full Marketplace` continuation card on desktop when the unfiltered featured grid has 5 items (`3×2` full symmetry).
- Converted mobile supporting Category (`min-[360px]:grid-cols-2`, 5th card spanning 2 cols) and City (`min-[360px]:grid-cols-2`) cards into compact 2-column mosaics and tuned section padding to `py-10 sm:py-14 lg:py-16`.
- Adapted `NeighborhoodDiscoverySection` to `xl:grid-cols-5` for 5 active localities (single crisp desktop row).
- Removed dead `_editorialFeed` SSR query and unused `_curatedPropertiesDataset` code from `page.tsx`.

## 3. Refinement Pass 2 & Final Creative Director Corrections (`final-desktop/`, `final-mobile/`)
- **Pass 2 Issue A (`first-viewport-1440x900.png`):** Unifying hero to `1280px` pushed `Advanced Filters` onto a dangling row, then adding `lg:flex-nowrap` wrapped chip text onto 2 lines inside buttons. **Fix:** Added `shrink-0 whitespace-nowrap` to `PropertyTypeSelector` chips inside an `overflow-x-auto no-scrollbar` strip so all chips + `Advanced Filters` + `Reset` stay cleanly single-line.
- **Pass 2 Issue B (`homepage-full-390x844.png`):** `"Greater Noida"` truncated slightly in 2-col mobile city tiles. **Fix:** Tuned `CityDiscoveryCard` tile title to `text-[15px] sm:text-lg` and padding `p-3 sm:p-4`.
- **Pass 2 Issue C (`homepage-full-1440x900.png`):** `View All Cities →` wrapped onto a second line by itself in Footer `Explore Cities`. **Fix:** Curated 7 flagship cities + `View All Cities →` on one crisp horizontal desktop row.

# Phase 13 — Production Search Specification

**Primary Files:**
- `src/components/search/location-autocomplete.tsx`
- `src/components/search/search-suggestion-row.tsx`
- `src/components/search/search-states.tsx`
- `src/components/search/mobile-search-overlay.tsx`
- `src/components/search/hero-search.tsx`
- `src/components/search/advanced-search-workspace.tsx`

---

## 1. Unified Search Input Specifications

- **Homepage Hero Omnibox (`HeroSearch`):** `48px` (`lg:52px`) input height, `14px` text, `18px` Slate Blue `Search` icon, explicit accessible label (`Search locality, project, or society`), Burgundy Prime focus ring, clear (`X`) button, selected State/District/Region chip indicator, and Burgundy Prime `Search Properties` submit button.
- **Search Results Toolbar (`AdvancedSearchWorkspace`):** `44px` (`h-11`) unified refinement row (`md:grid-cols-6 xl:grid-cols-12` — `City` `xl:col-span-2`, `LocationAutocomplete` `xl:col-span-4`, `Subtype` `xl:col-span-3`, `Keyword + Search CTA` `xl:col-span-3`) eliminating placeholder clipping across `768px`, `1024px`, `1280px`, `1440px`, and `1920px`.
- **Desktop Suggestion Popover:** Anchored cleanly below input (`top-[calc(100%+6px)]`, `z-50`), pinned Ivory Creme context header (`Searching in <City> & Across India` + `↑↓ Navigate · Enter Select`), and bounded scrollable body (`max-h-[380px] overflow-y-auto overscroll-contain`) ensuring total popover height stays `<= 420px` inside desktop viewports.

---

## 2. Mobile-First Search Overlay (`MobileSearchOverlay`)

- **Trigger (`< 768px`):** Compact toolbar button displaying active location (`MapPin` + `selectedCityOrRegionLabel` + `Search` icon).
- **Full-Screen Overlay (`h-[96dvh]` Radix Dialog/Sheet):**
  1. Compact `60px` Ivory Creme header with `40×40px` Back button (`Back to search results`), title, and active scope subtitle.
  2. Synced transaction tabs (`Buy`, `Rent`, `Lease`).
  3. Non-duplicated selected geography strip (`[📍 Noida ×]` + `[Sector 150 ×]`).
  4. Auto-focused `48px` `LocationAutocomplete` in `inlineResults` mode rendering Recent Searches + grouped suggestions directly in the scrollable viewport (zero clipped nested dropdowns).
  5. Optional Keyword / Project / RERA ID input (`44px`).
  6. Safe-area sticky footer (`pb-[max(0.875rem,var(--safe-bottom))]`) with `Clear` and Burgundy `Show Properties` CTA.
- **Modal Coordination:** Mutually exclusive with Prompt 12's mobile filter drawer (`handleOpenMobileSearch` closes `mobileSheetOpen`; `handleOpenMobileDrawer` closes `mobileSearchOpen`). Closing restores keyboard focus cleanly back to the opening trigger button (verified in Journey `AA`).

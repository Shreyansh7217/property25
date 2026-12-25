# Phase 12 — Mobile Filter Drawer Specification

**Responsive Breakpoint:** `< 1024px` (`820px`, `768px`, `430px`, `390px`, `360px`, `320px`)  
**Primary Implementation:** `src/components/search/advanced-search-workspace.tsx` + `src/components/ui/sheet.tsx` + `src/components/search/advanced-filter-panel.tsx`

---

## 1. Mobile Filter Trigger & Compact Utility Row

- Below `1024px`, the desktop `272px` sidebar hides (`hidden lg:block`) and the full-width results feed is led by a dedicated single-row utility bar (`min-h-10` controls):
  - **Left:** `Filters` button with `SlidersHorizontal` icon and active filter count badge (`activeChips.length`, Burgundy Prime filled when active).
  - **Center:** Accessible Sort dropdown (`Relevance`, `Newest First`, `Price: Low to High`, `Price: High to Low`, `Area: Largest First`).
  - **Right:** `Map` toggle button (compact icon on `<640px`, icon + label on `640px–1023px`).

---

## 2. Bottom Sheet Anatomy & Safe-Area Architecture

- **Container:** Radix Dialog-backed `SheetContent side="bottom"` with `h-[88dvh] max-h-[88dvh] rounded-t-2xl`, focus trap, Escape-to-close, backdrop scrim, and `role="dialog"`.
- **Unique Control IDs:** Passes `idPrefix="mobile-filter"` (vs. `desktop-filter` on desktop) to guarantee zero duplicate DOM `id` collisions across inputs and labels.
- **Sticky Ivory Creme Header (`min-h-[60px]`):**
  - Left: Dynamic category title (`Filter Residential`, `Filter Commercial`, etc.) + concise instruction (`Adjust your criteria below, then tap Apply Filters to update results.`).
  - Right: Burgundy Prime draft selection counter (`N selected`) + accessible close (`X`) button.
- **Independently Scrollable Body (`overflow-y-auto overscroll-contain`):**
  - Renders the exact same `AdvancedFilterPanel` components as desktop (`PropertyTypeFilter`, `BudgetRangeFilter`, `AreaRangeFilter`, `FilterGroupSection`), with BHK tiles automatically using `grid-cols-3` on mobile where the full sheet width comfortably fits `"Studio / 1 RK"` on one line.
  - All touch targets (`checkbox` rows, BHK tiles, preset chips, slider hit area, collapse triggers, action buttons) meet `>= 40–44px` comfortable touch sizing.
- **Sticky Safe-Area Footer (`pb-[max(0.875rem,var(--safe-bottom))]`):**
  - **Cancel (`ghost`, `h-11`):** Discards all draft edits, closes the sheet, and leaves live URL and property results untouched.
  - **Clear All (`outline`, `h-11`):** Resets `mobileDraftFilters` cleanly inside draft state without mutating live results until the user confirms `Apply Filters`.
  - **Apply Filters (`primary` Burgundy Prime `#6B0F29`, `h-11 flex-1`):** Commits `mobileDraftFilters` (resetting `page: 1`), triggers a single clean `/api/search/properties` request + URL sync, and closes the drawer. Shows exact selected draft count (`Apply Filters (1)`, `Apply Filters (3)`) without fabricating unverified draft result counts.

---

## 3. Verified Mobile Viewport Metrics

| Viewport | `innerWidth` | `scrollWidth` | Horizontal Overflow | Mobile Sheet Status |
|---|---|---|---|---|
| `820 × 1180` | `820` | `820` | `0px` | Drawer mode |
| `768 × 1024` | `768` | `768` | `0px` | Drawer mode |
| `430 × 932` | `430` | `430` | `0px` | Drawer mode |
| `390 × 844` | `390` | `390` | `0px` | Drawer + sticky footer verified (Journeys N, O, P PASS) |
| `360 × 800` | `360` | `360` | `0px` | Drawer mode |
| `320 × 640` | `320` | `320` | `0px` | Zero clipping or overflow |

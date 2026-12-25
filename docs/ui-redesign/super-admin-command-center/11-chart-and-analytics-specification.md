# 11 — Chart & Analytics Visualization Specification

## Component File
- `src/components/admin/admin-marketplace-chart.tsx` (`AdminMarketplaceGrowthChart`)

## Design & Integrity Decisions
1. **Zero Heavy Third-Party Chart Dependencies:** Implemented as a deterministic, pure-React accessible SVG visualization rather than adding Recharts/Chart.js/ApexCharts to the client bundle — contributing directly to `/admin`'s lean `230 kB` First Load JS.
2. **Honest Straight Line Segments (Section 25):** Uses `<polyline>` straight segments connecting observed interval totals (IST `Asia/Kolkata`). Never applies smooth Bézier/cubic curves that visually imply unobserved intermediate peaks or troughs.
3. **Approved Property25 Series Palette:**
   - **New Property Listings:** Burgundy Prime (`#6B0F29`, `strokeWidth: 2.5`, subtle `16% -> 1%` vertical fill gradient).
   - **Buyer Enquiries:** Slate Blue (`#2F4A64`, `strokeWidth: 2.25`).
   - **User Registrations** *(rendered only when `permissions.canViewUsers === true`)*: Emerald (`#047857`, `strokeWidth: 2`, `strokeDasharray: "4 3"` so line style reinforces color differentiation).
4. **Interactive Precision Readout & Keyboard Focus:**
   - Each interval renders an interactive `<rect tabIndex={0} role="button" aria-label="...">` band supporting both pointer hover and keyboard focus.
   - Focusing or hovering displays exact interval counts in the crisp readout strip above the SVG canvas along with a restrained vertical crosshair guide.
5. **WCAG 2.2 AA Accessible Data Table Alternative:**
   - Built-in `Chart` / `Data Table` toggle (`aria-pressed`, verified in `screenshots/10-growth-chart-table-mode-1440.png` and `tests/phase41-super-admin-command-center.test.tsx`) swaps seamlessly to a semantic `<table>` with `tabular-nums` alignment for screen-reader users and precise executive inspection.
6. **Honest Empty-History Behavior:** When `hasObservedActivity === false` (such as `screenshots/15-empty-state-1440.png`), renders `AdminEmptyPanel` explaining that no activity was recorded in the selected window instead of rendering a misleading flat-zero or fabricated chart.

## Non-Misleading Distribution Visuals (Sections 26 & 27)
- **User Role Distribution (`Users` tab):** Uses horizontal progress bars rather than a pie chart because Property25 accounts can hold multiple active roles simultaneously (e.g., `BUYER` + `OWNER`), accompanied by an explicit explanatory footnote.
- **Property Inventory Breakdown (`Inventory` tab):** Horizontal bars for `Residential Sale`, `Residential Rent & PG`, `Commercial`, `Plots & Land`, and `New Projects`, paired with two strictly separate status summary boxes distinguishing **Publication Status** (`Live`, `Draft`, `Paused`) from **Moderation Status** (`Pending`, `Rejected`).
- **Marketplace Cities (`Marketplace Cities` panel):** Ranked horizontal bars showing `active / total` Property25 listings per top Indian city with an explicit disclaimer that counts reflect internal Property25 inventory, not total regional supply.

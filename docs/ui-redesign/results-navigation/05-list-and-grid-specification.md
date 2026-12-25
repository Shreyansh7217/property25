# Phase 14 — List View, Grid View & Side-by-Side Comparison Specification

**Production Modules:**
- [`src/components/search/property-results-toolbar.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-results-toolbar.tsx)
- [`src/components/search/advanced-search-workspace.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/advanced-search-workspace.tsx)
- [`src/components/search/property-compare.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-compare.tsx)

---

## 1. Presentation Modes

### 1.1 List View (Default — `data-view-mode="list"`)
- Uses the horizontal marketplace listing card established in Prompt 11 (`PropertyCard variant="horizontal"` on desktop `>= md`, stacked vertical card on mobile `< md`).
- Optimized for scanning price, price-per-sq.ft., BHK/area specifications, locality context, advertiser role, shortlist heart, compare toggle, and primary `View Details` / `Enquire` CTA without opening every listing.

### 1.2 Grid View (`?view=grid`, `data-view-mode="grid"`)
- **Responsive Grid Geometry:** `grid-cols-1 sm:grid-cols-2` within the desktop search column (alongside the persistent 280px filter sidebar) so cards remain generous, readable, and aligned with uniform 16:10 photography (`aspect-[16/10]`) and equal bottom action alignment (`flex-col justify-between`).
- **Context Preservation:** Switching between `List` and `Grid` updates `?view=grid` / clears `?view=` via `window.history.replaceState` **without firing a redundant `/api/search/properties` request** and preserves every active filter, sort, search term, and pagination page.
- **Preference Persistence:** Persists `list` vs `grid` selection in `localStorage` (`bhumisetu_results_view`), while explicit URL parameters (`?view=grid`, `?view=list`, `?view=map`) always take precedence on initial load or page refresh.

---

## 2. Side-by-Side Property Comparison Refinement (`property-compare.tsx`)

Visual inspection of baseline capture `original-compare-modal.png` revealed a major visual-hierarchy flaw: every specification body cell in the comparison table rendered in Burgundy (`text-primary`), causing visual fatigue and drowning out the actual price row.

### 2.1 Phase 14 Brand Corrections
- **Sticky Comparison Dock (`aside[aria-label="Property comparison tray"]`):** Clean white surface with Soft Gray border, up to 4 selected listings with thumbnails, individual remove buttons, `Clear` reset, and Burgundy Prime **`Compare N Properties`** primary CTA.
- **Comparison Matrix (`PropertyCompareModal`):**
  - **Attribute Label Column:** Slate Blue (`text-slate-blue-700`) uppercase/medium labels on subtle neutral/Ivory tint.
  - **Price Highlight Row:** Ivory Creme (`bg-warm/65`) band with Burgundy Prime (`text-primary font-bold`) INR prices (`PriceDisplay`) for instant decision focus.
  - **Specification Body Cells (Location, BHK, Area, Furnishing, Facing, Floor, Possession, Parking, RERA, Advertiser):** Crisp Deep Slate (`text-foreground`) on alternating white / subtle surface bands (`bg-surface` / `bg-surface-muted/35`) for high-contrast scanning.
  - **Actions Row:** Primary Burgundy `View Details` links alongside secondary `Remove` controls; horizontal scroll container (`overflow-x-auto`) keeps 2–4 column comparisons usable on tablets and mobile.

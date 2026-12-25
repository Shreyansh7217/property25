# Phase 12 — Desktop Filter Sidebar Specification

**Primary Files:**
- `src/components/search/advanced-search-workspace.tsx`
- `src/components/search/advanced-filter-panel.tsx`
- `src/components/search/filter-group-section.tsx`
- `src/components/search/property-type-filter.tsx`
- `src/components/search/budget-range-filter.tsx`
- `src/components/search/area-range-filter.tsx`
- `src/components/search/active-filter-chips.tsx`
- `src/components/ui/checkbox.tsx`
- `src/components/ui/slider.tsx`

---

## 1. Layout & Sticky Geometry

- **Desktop Breakpoint:** `lg` (`>= 1024px`, verified across `1024px`, `1280px`, `1440px`, `1920px`).
- **Grid Architecture:** `lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-5`.
- **Sidebar Container (`aside[aria-label="Property filters"]`):**
  - Fixed `272px` column width so listing cards preserve full horizontal hierarchy.
  - Inner sticky card (`sticky top-[132px] max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl border border-border bg-surface shadow-subtle`) scrolls independently of the property feed without overlapping the sticky header or horizontal search refinement bar.
- **Sidebar Header:** Ivory Creme (`bg-warm/55`) top bar displaying `SlidersHorizontal` icon in Burgundy Prime, Manrope Bold `Filters` title, Burgundy count badge (`activeChips.length`), and right-aligned `Clear All` action (disabled cleanly when count is `0`).

---

## 2. Three-Level Progressive Information Architecture

1. **Level 1 — Essential Filters (Expanded by Default):**
   - **Property Type:** Rounded-square multi-select checkboxes (`rounded-[4px]`, Burgundy `#6B0F29` checked fill) showing the first 5 category subtypes with `"Show More Types (+N)"` expansion.
   - **Purchase Budget (INR) / Monthly Rent Budget:** Live Ivory Creme summary readout pill (`Any purchase budget` / `₹2 Cr – ₹5 Cr`), non-linear dual-handle slider with milestone ticks, spinner-free synced Min/Max INR inputs with live Lakh/Crore helper labels, and backend quick-select brackets.
   - **BHK Configuration (Residential only):** `2-column` single-line button grid (`min-h-10`, `whitespace-nowrap`) preventing `"Studio / 1 RK"` line wrapping inside `272px`.
   - **Context-Specific Essentials:** PG Eligibility/Sharing for `pg-coliving`; Road Width for `land-plots`.
2. **Level 2 — High-Value Refinements:**
   - **Area Size** (collapsed by default unless active, showing summary preview like `"150+ Sq. Yd."` when collapsed): Measurement Basis + Area Unit + Sq. Ft. slider + Min/Max inputs + transparent Sq. Ft. conversion pill.
   - **Furnishing Status** (expanded where supported), **Possession Status** (`BUY` only), **Posted By**, and **Minimum Workstations** (Commercial/Coworking).
3. **Level 3 — Advanced Filters (`More Filters (+N)` Toggle):**
   - Collapsed behind a single clean button showing the exact hidden group count (`More Filters (+7)` on Residential Buy). Auto-expands automatically whenever any Level 3 filter is active (e.g., via deep link or URL refresh).
   - Houses `Property Age`, `Floor Preference`, `Facing Direction`, `Ownership Type`, `Minimum Bathrooms`, `Covered / Reserved Parking`, `Available By Date`, `Maximum Security Deposit`, `Amenities` (when present in DB), `Listing Quality & Media`, and dynamic `dyn_*` attributes.

---

## 3. Group Header Micro-Anatomy & Active Chip Bar

- **Collapsible Header (`FilterGroupSection`):** `min-h-11` keyboard-accessible button (`aria-expanded`, `aria-controls`) with Manrope Bold `13.5px` Deep Slate title, compact circular Burgundy Prime count pill (`18px × 18px`) preventing title truncation even for long labels like `Purchase Budget (INR)` and `BHK Configuration`, rotating `ChevronDown`, and dedicated `h-7 w-7` per-group `Reset <Title>` button.
- **Collapsed Summary Line:** When a group with active selections is collapsed, a single Slate Blue line previews the selection (e.g., `₹2 Cr – ₹5 Cr`, `3 BHK`, `Apartment`).
- **Active Filter Chips (`ActiveFilterChips`):** Positioned immediately above the results count/sort bar; displays `ACTIVE (N)`, removable chips (`aria-label="Remove <label> filter"`), progressive overflow collapse beyond `6` chips (`+N more` / `Show less`), and right-aligned `Clear all`.

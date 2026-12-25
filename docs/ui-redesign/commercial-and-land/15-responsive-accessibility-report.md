# 15 — Responsive & Accessibility Report

## 10-Viewport Responsive Sweep (`1920px` down to `320px`)
Executed automated Playwright geometry verification (`document.documentElement.scrollWidth <= window.innerWidth`) across **10 viewports × 3 critical routes = 30 checks** (`docs/ui-redesign/commercial-and-land/screenshots/final/qa-report.json`):

| Viewport Width | `/categories/commercial` | `/categories/land-plots` | `/properties?category=commercial` |
|---:|:---:|:---:|:---:|
| `1920px` (Ultra-wide desktop) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `1440px` (Standard desktop) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `1280px` (Laptop) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `1024px` (Small laptop / tablet landscape) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `820px` (iPad Air portrait) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `768px` (Tablet portrait) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `430px` (Large mobile) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `390px` (Standard mobile) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `360px` (Compact Android) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |
| `320px` (Minimum mobile) | PASS (`0px` overflow) | PASS (`0px` overflow) | PASS (`0px` overflow) |

**Result:** **30 / 30 viewports PASSED with 0px horizontal overflow.**

## Accessibility Audit (WCAG 2.2 AA)
1. **Color Contrast & Locked Palette (`node scripts/design-system/validate-tokens.mjs`):**
   - `5/5` locked brand palette tokens exact (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`).
   - `30/30` WCAG 2.2 AA contrast pairs passed (including `14.73:1` Ink on White, `13.41:1` Ink on Ivory Creme, `12.17:1` White on Burgundy Prime, `9.19:1` White on Slate Blue, `12.17:1` focus indicator on White).
2. **Semantic Landmarks & Heading Hierarchy:**
   - Single `<h1>` per route (`Explore Property Categories`, `Find the right space for your business`, `Warehouses, factories & industrial spaces`, `Coworking desks, private cabins & managed offices`, `Find the right land for your plans`, `Buy Commercial in India`, `Buy Land / Plots in India`).
   - Logical `h1 → h2 → h3` hierarchy and `aria-labelledby` regions on subtype grids, live inventory, converter, budget, and FAQ sections.
3. **Keyboard & Dialog Accessibility:**
   - Mobile commercial filter drawer verified via Playwright: opens with `role="dialog"`, maintains `0px` horizontal overflow at `390×844`, and closes reliably via `Escape` key.
   - All native `<select>` and `<input>` fields inside `CategoryQuickFilters` and `LandAreaQuickConverter` have explicit `<label htmlFor="...">` bindings and `focus:ring-2 focus:ring-primary/15` focus visibility.
4. **Touch Targets:**
   - Interactive inputs, selects, buttons, and segmented controls use `h-11` (`44px`) or `>= 36–44px` hit areas cleanly spaced to prevent mis-taps on `320px`–`430px` viewports.

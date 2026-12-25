# 28 — Visual Refinement Report (3-Pass Playwright Audit)

## Pass 1 — Initial Multi-Viewport Audit (`26` Captures, `10` Viewports)
Playwright captured 26 full-page and interactive screenshots across `1920`, `1440`, `1280`, `1024`, `820`, `768`, `430`, `390`, `360`, and `320` (`0` document/`<main>` overflows, `0` console/page errors). Direct visual inspection of the rendered PNGs caught **7 real UX and visual defects**:
1. **4-Column Lead Source Legend Truncation (`1440px`, `1280px`):** Side-by-side donut + legend squeezed channel names to `"P... 36 (56.3%)"` (`1440px`) and dot-only (`1280px`).
2. **Full-Width Traffic SVG Letterboxing & Mobile Vertical Deadspace (`1440px` Property Performance, `390px`):** Fixed `h-[220px] sm:h-[270px]` created horizontal padding on wide desktop and excessive empty vertical padding on mobile.
3. **`1280px` Property Rankings Right-Edge Clipping:** `Inspect ↗` slightly clipped (`"Insp"`) inside the `lg:col-span-8` grid at `1280px` with sidebar open.
4. **`1024px` Tablet Squeeze with Sidebar Open:** `lg:grid-cols-12` squeezed `Views by Assigned Agent` names (`"Meera Ka..."`) and wrapped `63.6% completed` onto 2 lines.
5. **Mobile Horizontal Table Clipping (`390px`, `320px`):** `Top Performing Properties` hid `Views`, `Enquiries`, `Enq / View`, and `Inspect` off-screen in a scrolled desktop table, and `Agent Lead Conversion` clipped `Win Rate` at `320px`.
6. **Mobile Active Tab Visibility (`390px`):** Selecting `Property Performance` or `Commercial Spend` left the active tab scrolled off the right edge of the tab bar.
7. **Preview Fixture Rounding Discrepancy (`7D`) & Data Table Hint Banner:** `7D` preview fixture summed `bySource` to `23` while `totalLeads` rounded to `22`; `Data Table` mode kept the chart hover hint banner visible above the table.

## Pass 2 — Concrete Production Refinements Applied
1. Added `layout="stacked" | "horizontal"` to `LeadSourceDonutChart` (`stacked` in 4-col Overview, `horizontal` in full-width Leads tab) + interactive focusable `<button>` legend rows.
2. Switched `BrokerTrafficTrendChart` SVG to fluid `block h-auto w-full`, hid the hover hint banner in `Data Table` mode, and added an actionable `"Add New Property"` CTA in empty traffic states when `activeListings === 0`.
3. Updated `Property Performance` rankings grid to `xl:grid-cols-[minmax(0,1fr)_272px]` and `Pipeline` grid to `xl:grid-cols-12`, tightened table cell padding, and added `shrink-0 whitespace-nowrap` to `SiteVisitPerformancePanel`'s completion badge.
4. Built dedicated mobile card stacks for **Top Performing Properties (`md:hidden`)** and **Agent Lead Conversion (`sm:hidden`)**, and stacked `Overdue Tasks` + `Closed Lost` cleanly via `grid-cols-1 sm:grid-cols-2`.
5. Added `scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" })` on the active domain tab button.
6. Reconciled preview CRM fixture presets so `totalLeads === sum(byStatus) === sum(bySource) === sum(byAgent)` across `7D`, `30D`, and `90D`.

## Pass 3 — Final Verification (`26` Captures, `10` Viewports)
Re-ran `qa-phase34.mjs` and visually inspected updated Pass 3 PNGs across `1920`, `1440`, `1280`, `1024`, `390`, and `320`:
- **Captures:** `26 / 26`
- **Document & `<main>` Overflows:** `0 / 26`
- **Broken Images / Console Errors / Page Errors:** `0 / 0 / 0`
- **Interactive Checks:** `7 / 7 PASSED` (`7D range switch`, `30 interactive chart points`, `Data Table toggle`, `MetricInfoPopover`, `Metric Guide Sheet drawer`, `Error banner shown`, `Retry recovery clears error`).
- Every Pass 1 visual defect confirmed resolved in Pass 3 PNGs.

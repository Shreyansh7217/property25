# 21 — Mobile Analytics Design Specification

Designed intentionally for small screens (`430px`, `390px`, `360px`, and `320px`) rather than horizontally compressed from desktop tables.

## 1. Mobile Structural Refinements Implemented (Passes 1–3)
1. **Responsive Header Controls:** Synchronized `7D | 30D | 90D` segmented control, compact icon-only `Refresh` button (`hidden sm:inline` label), and crisp `Metric Guide` button wrap gracefully without overflow.
2. **Auto-Centered Domain Tab Strip:** Horizontal scrollable `role="tablist"` automatically scrolls the active tab into center view (`scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" })`) whenever `Leads & Pipeline`, `Property Performance`, or `Commercial Spend` is active.
3. **Single-Column KPI Stack (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`):** Full-width readable KPI values, scope badges, and `MetricInfoPopover` touch targets at `320px–430px`.
4. **Zero-Deadspace Responsive SVG Charts:** `BrokerTrafficTrendChart` uses `viewBox="0 0 760 264"` with `block h-auto w-full` (eliminating vertical deadspace) and touch-friendly tap inspection banner above the plot (`aria-live="polite"`) plus 1-tap `Data Table` toggle.
5. **Stacked Lead Source Donut:** Centered `160px` SVG donut above full-width interactive `<button>` channel rows — zero label truncation down to `320px`.
6. **Dedicated Mobile Card Stacks (`md:hidden` / `sm:hidden`):**
   - **Top Performing Properties (`md:hidden`):** Displays full property title (`line-clamp-2`), ref/agent, status badge, 3-column compact metric strip (`Views` / `Enquiries` / `Enq/View`), and direct `Inspect ↗` link — zero horizontal table scroll.
   - **Agent Lead Conversion (`sm:hidden`):** Displays Agent Name, `N leads · M won`, and `X% win` pill — zero clipping at `320px`.
   - **Overdue Tasks & Closed Lost:** Stacks cleanly in `grid-cols-1 sm:grid-cols-2` at `320px`.
7. **Overflow Discipline:** `0` document overflows and `0` `<main>` container overflows across `430px`, `390px`, `360px`, and `320px`.

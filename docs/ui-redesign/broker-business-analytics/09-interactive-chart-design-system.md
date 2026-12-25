# 09 — Interactive Chart Design System

All production charts reside in [`src/components/broker/broker-analytics-charts.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-analytics-charts.tsx) with **zero third-party charting dependencies** (`0` added npm packages).

## 1. `BrokerTrafficTrendChart` (Daily Views Bar + Unique Visitors Line)
- **Zero-Based Linear Y-Axis:** Upper bound rounded up to clean multiples of 4 (`Math.max(4, Math.ceil(maxDataVal / 4) * 4)`) with 5 crisp Soft Gray `#D5D9DD` gridlines (`0%, 25%, 50%, 75%, 100%`).
- **Dual Visual Encoding:**
  - `Total Views`: Architectural Burgundy Prime (`#6B0F29`) rounded-top vertical bars (soft base fill rising to solid `#6B0F29` when inspected).
  - `Unique Visitors`: Crisp Slate Blue (`#2F4A64`) polyline with circular point markers (highlighted ring on active index).
- **Toggleable Series Legend:** `Total Views` and `Unique Visitors` pills use `aria-pressed` and enforce a minimum of 1 active series (`toggleSeries` prevents blanking both).
- **Non-Occluding Live Inspection Banner:** Hovering, clicking, tapping, or focusing any day bucket (`role="button" tabIndex={0}` with `ArrowLeft`/`ArrowRight` keyboard scrubbing!) updates an `aria-live="polite"` micro-banner above the chart with exact date (`DD MMM (YYYY-MM-DD)`), total views, and unique visitors — zero floating tooltip occlusion on mobile or desktop.
- **Accessible Equivalent Data Table Toggle:** Clicking `Data Table` replaces the SVG with a scrollable, sticky-header semantic `<table>` (`Date (UTC)`, `Total Views`, `Unique Visitors`) for WCAG 2.2 AA compliance.
- **Responsive Aspect Ratio:** `viewBox="0 0 760 264"` with `block h-auto w-full` prevents both desktop horizontal letterboxing and mobile vertical whitespace.

## 2. `LeadSourceDonutChart` (Part-to-Whole Acquisition Mix)
- Caps visible slices at **5** (top 4 sources + aggregated `Other Sources` if >5 exist).
- Brand-aligned muted categorical palette: `#6B0F29`, `#2F4A64`, `#5B7A94`, `#9E3B56`, `#8B95A1`.
- Supports `layout="stacked"` (centered donut above full-width interactive button legend in the 4-col Overview card — zero label truncation) and `layout="horizontal"` (side-by-side in the full-width `Leads & Pipeline` tab).
- Clicking, hovering, or keyboard-focusing any slice/legend item highlights that stroke (`strokeWidth 20 → 24`) and updates the center total/percentage stat.

## 3. `CrmPipelineDistributionChart` & `SiteVisitPerformancePanel`
- Horizontal proportional bars with exact count + cohort percentage (`tabular-nums`) and direct CRM filter deep-links (`/dashboard/broker/leads?status=...`).
- Explicit footnote clarifies **current stage distribution** (never falsely claiming historical step-by-step cohort transitions).

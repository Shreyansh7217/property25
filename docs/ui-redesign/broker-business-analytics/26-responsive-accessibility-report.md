# 26 — Responsive and Accessibility Report

## 1. Ten-Viewport Responsive Matrix (Pass 3 Playwright Verification)

| Viewport Class | Width × Height | Captures Checked | Document Overflow | `<main>` Overflow | Visual Verification Notes |
|---|---|---|---|---|---|
| Ultra-wide Desktop | `1920 × 1080` | `desktop/01-overview-1920.png` | `0` (`false`) | `0` (`false`) | Full 4-col KPI strip, 8/4 Traffic + Stacked Donut, crisp spacious rankings |
| Standard Desktop | `1440 × 900` | `02`, `04`, `05`, `06`, `07`–`15` | `0` (`false`) | `0` (`false`) | Zero legend truncation, edge-to-edge Property Performance chart, clean Popover/Sheet |
| Compact Laptop | `1280 × 800` | `desktop/03-overview-1280.png` | `0` (`false`) | `0` (`false`) | All 6 columns in Top Performing Properties visible with `Inspect ↗` unclipped |
| Landscape Tablet | `1024 × 1366` | `tablet/16-overview-1024.png` | `0` (`false`) | `0` (`false`) | Pipeline & Property splits cleanly stack below `xl`, eliminating sidebar squeeze |
| Portrait Tablet (Large) | `820 × 1180` | `tablet/17-overview-820.png` | `0` (`false`) | `0` (`false`) | 2-column KPI grid, full-width charts, readable tables |
| Portrait Tablet (Standard) | `768 × 1024` | `tablet/18-overview-768.png`, `19-leads-768.png` | `0` (`false`) | `0` (`false`) | Clean drawer navigation, crisp horizontal Lead Source donut on Leads tab |
| Large Mobile | `430 × 932` | `mobile/20-overview-430.png` | `0` (`false`) | `0` (`false`) | Single-column KPI stack, dedicated mobile property & agent cards |
| Standard Mobile | `390 × 844` | `21`, `24`, `25`, `26` | `0` (`false`) | `0` (`false`) | Auto-centered active domain tabs, zero chart vertical deadspace |
| Compact Mobile | `360 × 800` | `mobile/22-overview-360.png` | `0` (`false`) | `0` (`false`) | Full channel names legible, zero horizontal scroll |
| Smallest Mobile | `320 × 740` | `mobile/23-overview-320.png` | `0` (`false`) | `0` (`false`) | Single-line `63.6% completed` pill, compact agent & property cards, zero clipping |

## 2. WCAG 2.2 AA Accessibility Implementation
- **Semantic Chart Equivalents:** `BrokerTrafficTrendChart` provides a one-click `Data Table` toggle exposing an accessible semantic `<table>` (`Date (UTC)`, `Total Views`, `Unique Visitors`), plus `role="img"` + descriptive `aria-label` on all SVGs.
- **Keyboard Operability:** Every daily bucket in `BrokerTrafficTrendChart` is keyboard-focusable (`role="button" tabIndex={0}`) with `ArrowLeft` / `ArrowRight` scrubbing updating an `aria-live="polite"` inspection readout; every slice legend entry in `LeadSourceDonutChart` is a focusable `<button type="button">` with visible `focus-visible:ring-2`.
- **ARIA State Contracts:** Date range buttons expose `aria-pressed`; series toggle pills expose `aria-pressed`; domain tabs expose `role="tablist"` / `role="tab"` / `aria-selected`; error banner uses `role="alert"`; inline metric info triggers use explicit `aria-label="Metric definition for <Label>"`.
- **Portal Theme Scoping:** Radix Popover (`MetricInfoPopover`) and Sheet (`Metric Guide`) mount with `.property25-theme.property25-broker-shell` so high-contrast foreground/surface tokens persist inside portaled DOM subtrees.
- **Color Independence:** Series never rely on color alone — bars vs. line+markers differentiate Views vs. Unique Visitors, and exact numeric counts + percentages accompany every donut and pipeline bar.

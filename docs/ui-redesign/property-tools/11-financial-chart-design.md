# 11 — Financial Chart Design System

Implemented in [`src/components/calculators/financial-charts.tsx`](../../../src/components/calculators/financial-charts.tsx) as zero-dependency, accessible, responsive SVG & semantic-HTML charts — eliminating heavy chart-library bundle overhead while enforcing 100% locked Property25 palette governance.

## Brand Chart Palette (`P25_CHART_COLORS`)
- **Primary Series (`#6B0F29` Burgundy Prime):** Principal Amount, Illustrative Home Loan, Gross Annual Rent, Upfront Cash Contribution, Lowest Total Cost Offer.
- **Secondary Series (`#2F4A64` Slate Blue):** Total Interest Payable, Available Down Payment, Effective Annual Rent, Planned Home Loan Principal, Prepayment Comparison Curve.
- **Tertiary / Neutral (`#1E2936` Deep Slate):** Supporting cost breakdowns, axis values, hovered readouts.
- **Tracks & Gridlines (`#D5D9DD` Soft Gray):** Donut background ring, dashed horizontal balance ticks, horizontal bar tracks.
- **Strictly Prohibited:** 3D charts, rainbow palettes (`#2563EB`, `#D97706`, bright emerald green), fake chart curves, unlabelled axes, or relying solely on color to communicate values.

## Chart Suite & Accessibility Safeguards
1. **`FinancialDonutChart`:**
   - `176px` mobile / `196px` desktop SVG donut (`viewBox="0 0 168 168"`).
   - Interactive mouse hover AND keyboard focus (`tabIndex={0}`) on legend rows highlight the corresponding arc and display exact compact INR + `% share` in the donut center.
   - `<svg role="img" aria-label="...">` provides complete textual breakdown alongside visible exact INR + `%` outside the ring.
   - Handles `0%` interest cleanly (renders full `100%` Burgundy Principal ring without empty/NaN arcs).
2. **`LoanBalanceCurveChart`:**
   - Plots actual yearly closing balance points from `Year 0` (`P`) to `Year N` (`₹0`) with a subtle `rgba(107, 15, 41, 0.09)` area fill and optional Slate Blue dashed Prepayment comparison overlay.
   - Interactive invisible year hit-columns display exact `Year N: ₹Balance` (plus prepayment comparison when active) cleanly in the chart header — zero clipped absolute tooltip popups.
3. **`AnnualPrincipalInterestChart`:**
   - Stacked vertical bar chart showing how early-year Slate Blue interest transitions into late-year Burgundy Prime principal repayment across every loan year (`Y1`–`YN`).
   - Every bar is a keyboard-focusable `<button aria-label="Year X: Principal ₹..., Interest ₹...">` updating the header summary live on hover, focus, or tap.
4. **`HorizontalComparisonBars`:**
   - Responsive full-width proportional bars used on Down Payment, Rental Yield, Buying Cost, and Home Loan Comparison; guaranteed zero horizontal clipping down to `320px`.

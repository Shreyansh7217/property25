# 17 — Visual Refinement Report (Passes 1 → 3)

## Baseline Visual Audit (Before Phase 23)
Captured 8 baseline desktop (`1440×900`) and mobile (`390×844`) screenshots in `docs/ui-redesign/property-tools/screenshots/baseline/` and diagnosed 7 major visual and functional defects:
1. `EditorialPageHero` crushed calculator H1 headings onto **5–6 awkward narrow lines** (`~240px` tall) next to 9 horizontal `CalculatorNavPills`, pushing calculator workspaces down the page.
2. Legacy `text-primary` classes painted form labels, numeric input text, table headers, and balances in Burgundy instead of Deep Slate (`#1E2936`).
3. Off-brand royal blue (`#2563EB`), bright amber (`#D97706`), and emerald green (`#10B981`) colored donut charts, balance curves, and rental yields (including arbitrary green investment styling on positive net yield).
4. Heavy dark `bg-inverse` slabs sat inside every calculator result panel and twice on the `/resources` tools hub.
5. Plain native `<input type="range">` sliders and legacy native `<select>` dropdowns clashed with Property25's design system.
6. Area Converter `handleSwap` did not preserve the represented physical area on swap, and lacked a quick conversion reference table.
7. EMI Amortization lacked an `Opening Balance` column and an annual Principal vs Interest visualization.

## Pass 1 Redesign & Visual Inspection
Implemented the complete Phase 23 redesign across all 8 calculators, Tools Hub, `CalculatorShell`, `CalculatorResultHero`, Radix sliders, locked-palette SVG charts, precision-preserving unit swap, and quick area reference table. Captured 18 desktop and mobile screenshots in Pass 1 and inspected pixels closely.

### 4 Concrete Defects Caught by Pass 1 Pixel Inspection
1. **PDP Inline EMI Color Inversion (`pdp-emi-integration-1440.png`):** Inline `PropertyEMICalculator` rendered Principal in Slate Blue and Interest in Burgundy — the opposite of the main EMI Calculator (`Burgundy Prime` = Principal, `Slate Blue` = Interest).
2. **Rental Yield Misaligned Side-by-Side Inputs (`rental-yield-desktop-1440.png`):** Long right-column label `"Property Tax & Other Annual Costs"` wrapped onto 2 lines next to 1-line `"Annual Maintenance Costs"`, misaligning the two inputs vertically by `22px`.
3. **Mobile Result Hero Badge Squeeze (`emi-mobile-390.png`):** `"Monthly Reducing Balance"` badge sat beside the primary EMI on `390px` mobile, squeezing the EMI subtitle into a narrow `130px` column.
4. **Mobile Amortization Year Label Wrap (`emi-mobile-390.png`):** `"Year 1"`–`"Year 6"` wrapped onto two lines inside narrow mobile table cells.

## Pass 2 Corrections & Pass 3 Final Sign-Off
Fixed all 4 defects in `property-emi-calculator.tsx`, `area-and-yield-clients.tsx`, `calculator-primitives.tsx`, and `emi-calculator-client.tsx`, rebuilt cleanly, re-captured all Pass 3 screenshots, and visually verified every fix:
- PDP inline EMI bar matches standalone EMI Calculator (`Burgundy Prime` = Principal, `Slate Blue` = Interest).
- Rental Yield Maintenance & Property Tax inputs align pixel-perfect on the same horizontal baseline.
- `CalculatorResultHero` places eyebrow + badge cleanly on the top row above full-width `42px` Burgundy Prime primary figures across desktop and `390px`/`320px` mobile.
- Single-line `whitespace-nowrap` amortization year cells on mobile.
- `50/50` responsive viewport checks (`1920px`–`320px`) passed with `0px` horizontal overflow, `0` console errors, `0` page errors, and `39–40px` single-line H1 headings across all 9 tool routes.

# 04 — Calculator Component Architecture

Pure calculation logic (`src/lib/calculators/*`) is completely decoupled from React presentation (`src/components/calculators/*`), with zero duplicated formulas across pages.

## Shared Architectural Primitives (`src/components/calculators/calculator-primitives.tsx`)
| Component | Responsibility |
|---|---|
| `CalculatorShell` | Full-width compact architectural header (`max-w-[1280px]`, single-line H1, breadcrumbs, `CalculatorNavPills`), print-only clean header, `PropertyPrefillBanner`, 12-column responsive 2-column workspace (`balanced` / `input-wide` / `result-wide`), full-width children slot (charts, amortization, reference tables, methodology), and `ToolRelatedLinks` |
| `CalculatorResultHero` | Warm Ivory Creme (`bg-warm/65`) result hero with eyebrow + badge cleanly aligned on the top row above full-width `42px` Burgundy Prime primary value (`tabular-nums`) and subtitle |
| `NumericFieldWithSlider` | Raw-string controlled input (`h-12`, `inputMode="decimal"`, never silently mutates empty input), live formatted badge, optional quick preset chips, inline accessible error message (`role="alert"`), and synchronized Property25 Radix `<Slider>` (`@radix-ui/react-slider`) with Burgundy Prime range and `aria-valuetext` |
| `CalculatorResetButton` | Restores documented illustrative defaults locally without page reload or touching auth/location state |
| `CalculatorActionBar` | Copy formatted summary, optional privacy-safe share link (omitted on personal-income tools), and browser Print |
| `AssumptionDisclosure` | Visible neutral or amber contextual disclaimer box |
| `CalculationErrorState` | Clear `role="alert"` state replacing stale results whenever inputs are invalid, with 1-click `Restore Valid Defaults` |
| `HowThisWorksSection` | 3-column educational formula & methodology explainer with explicit disclaimer |
| `CalculatorSkeleton` | Layout-matched loading skeleton wired to `src/app/(public)/resources/loading.tsx` |

## Brand-Aligned Data Visualization Module (`src/components/calculators/financial-charts.tsx`)
- `FinancialDonutChart`: Interactive hover/focus SVG donut (`176px`–`196px`) with center inspection readout and accessible `<svg role="img" aria-label={...}>`.
- `LoanBalanceCurveChart`: Remaining balance trajectory curve with soft Burgundy area fill, interactive year-column hover inspection, and optional Slate Blue dashed prepayment comparison overlay.
- `AnnualPrincipalInterestChart`: Stacked yearly Principal (`#6B0F29`) vs Interest (`#2F4A64`) vertical bar chart with keyboard-focusable year bars and live top readout.
- `HorizontalComparisonBars`: Zero-clipping mobile-safe proportional bars for Down Payment, Rental Cashflow, Buying Cost, and Loan Offer Comparison.

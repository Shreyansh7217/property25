# 12 — Component Source Registry

Zero new third-party dependencies were added during Phase 23; every control builds directly on Property25's audited design-system primitives and verified upstream libraries.

| Component / Utility | Local Production Path | Upstream Source Reference | License & Compatibility |
|---|---|---|---|
| `Slider` (used in `NumericFieldWithSlider` & `PropertyEMICalculator`) | `src/components/ui/slider.tsx` | Radix UI Slider (`https://www.radix-ui.com/primitives/docs/components/slider`, `@radix-ui/react-slider@1.6.1`) + shadcn/ui pattern (`https://ui.shadcn.com/docs/components/slider`) | MIT; full WAI-ARIA `role="slider"`, `Arrow` / `Home` / `End`, touch drag, customized to Burgundy Prime `#6B0F29` & Soft Gray `#D5D9DD` |
| `CalculatorShell`, `CalculatorResultHero`, `NumericFieldWithSlider`, `CalculatorSkeleton` | `src/components/calculators/calculator-primitives.tsx` | Custom Property25 financial primitives | React 19 / Next.js 15 / Tailwind 3.4 |
| `FinancialDonutChart`, `LoanBalanceCurveChart`, `AnnualPrincipalInterestChart`, `HorizontalComparisonBars` | `src/components/calculators/financial-charts.tsx` | Custom zero-dependency accessible SVG charts (evaluated Recharts `https://recharts.org/` & Chart.js `https://www.chartjs.org/`; retained zero-overhead SVG to keep `/resources/*` routes under `7 kB` JS) | Native SVG + ARIA |
| `ToolsHubClient` | `src/components/calculators/tools-hub-client.tsx` | Custom Property25 hub layout | Next.js App Router RSC-compatible |
| `EmiCalculatorClient`, `AffordabilityCalculatorClient`, `DownPaymentCalculatorClient`, `AreaConverterClient`, `RentalYieldCalculatorClient`, `StampDutyCalculatorClient`, `BuyingCostCalculatorClient`, `HomeLoanComparisonClient` | `src/components/calculators/*` | Upgraded Property25 calculator clients | Zero breaking route/API/test changes |
| `Lucide Icons` | `lucide-react` | `https://lucide.dev/` | ISC |

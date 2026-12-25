# 02 — Competitor Calculator Research & Benchmarking

Conducted structured UX benchmarking across Indian real estate marketplaces, Indian retail banks, and international mortgage/financial utilities via live web research.

## Platforms Benchmarked
- **Indian Real Estate Marketplaces:** `99acres.com`, `housing.com`, `magicbricks.com`, `squareyards.com`, `nobroker.in`
- **Indian Banking & Lending Portals:** `hdfcbank.com`, `icicibank.com`, `sbi.co.in`, `axisbank.com`
- **International Mortgage & Financial Utilities:** `zillow.com`, `bankrate.com`, `calculator.net`

*(Note: Direct automated scraping of bank portals was avoided; verified UX patterns were synthesized from live search research and established financial calculator design benchmarks without fabricating direct measurements.)*

## Adopted Patterns Adapted to Property25
1. **Dual-Control Financial Inputs (Banks + Housing.com + Zillow):** Synchronized editable numeric input + interactive range slider + 1-click quick-preset chips (`₹30 L`, `₹50 L`, `₹75 L`, `₹1 Cr`, `₹2 Cr`), updating instantaneously without a "Calculate" submit button.
2. **Result-First Two-Column Desktop Split (HDFC / Zillow / Bankrate):** Full-width compact header + balanced input panel on the left and immediate primary financial figure (`42px` tabular numerals) + Principal vs Interest donut chart on the right, keeping primary results visible above the fold.
3. **Progressive Disclosure on Complex Calculators (Zillow Affordability):** Keep core inputs (`Income`, `Existing EMIs`, `Down Payment`, `Rate`, `Tenure`, `Comfort Ratio`) front-and-center while tucking optional `Other Fixed Expenses` and `Manual EMI Cap` into a clean collapsible block.
4. **Amortization Transparency (SBI / Bankrate / Calculator.net):** Provide both visual trajectory (`Remaining Balance` curve + `Annual Principal vs Interest` stacked bars) and an expandable Yearly → Monthly table (`Opening Balance`, `Total Payment`, `Principal Paid`, `Interest Paid`, `Closing Balance`).
5. **Neutral, Non-Promotional Yield Presentation:** Distinguish Gross vs Unlevered Net Rental Yield transparently with vacancy and operating costs — avoiding bank-style promotional badges or arbitrary "good investment" green coloring.
6. **State-Explicit Indian Land Measurement (99acres / Magicbricks):** Pair exact international constants (`1 sq.yd. = 9 sq.ft.`, `1 Acre = 43,560 sq.ft.`) with explicit state-scoped regional revenue definitions (`Pucca Bigha UP/NCR`, `West Bengal Bigha`, `Marla/Kanal PB/HR`, `Guntha`, `Ground`, `Cent`), precision-preserving Swap, and a multi-unit reference table.

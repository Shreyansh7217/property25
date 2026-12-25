# 04 — Competitor Research & Benchmarking

Conducted focused commercial real estate and land marketplace benchmarking via live web research across Indian and international leaders before establishing Property25's Phase 22 architecture.

## Benchmarks Inspected
1. **99acres Commercial & Plots (India):** Clear separation of `Buy / Lease` commercial intents, prominent carpet vs super built-up area callouts, dedicated plot/land filters (`Road Width`, `Boundary Wall`, `Corner Plot`), and explicit subtype entry points (`Office Space`, `Shops & Showrooms`, `Warehouses`, `Plots/Land`).
2. **Magicbricks Commercial & Plots (India):** High-clarity price-per-sq.ft. display, fit-out status tags (`Bare Shell`, `Warm Shell`, `Furnished`), and direct links to regional Indian land unit calculators (`Bigha`, `Guntha`, `Marla`, `Cent`, `Sq.Yd.`).
3. **Housing.com & Square Yards (India):** Clean visual asset-class cards with calm typography, structured city links, and category-appropriate budget chips rather than cluttered banner walls.
4. **LoopNet & CommercialCafe (US/Global Commercial):** Business-grade visual restraint — tabular numbers for lease rates (`₹/sq.ft. / mo`), lease vs purchase separation, zero residential bedroom/bathroom icons on commercial cards, and structured infrastructure highlights (power, parking, loading, floor plate).
5. **CBRE & JLL (Global Institutional CRE):** Architectural photography framing, calm neutral surfaces, concise spec density, and dignified due-diligence disclaimers.
6. **Land.com (US/Global Land):** Plot area prominence in both square feet and acres/hectares, land classification badges (`Residential`, `Commercial`, `Industrial`, `Agricultural`), road access clarity, and honest non-cadastral measurement notes.

## Adopted Principles for Property25 (Without Copying Any Competitor)
- **Zero Residential Bleed:** Hide BHK chips, bedroom labels, and Home Loan EMI widgets on leased commercial spaces, warehouses, and plots.
- **Honest Area & Pricing Semantics:** Show `₹/sq.ft. / mo` on leased offices/retail, show `Acres` secondary equivalents on plots `≥ 4,356 sq.ft.`, and display `"Price on Request"` when `amountInr <= 0`.
- **State-Explicit Indian Land Measurement:** Never publish a single "universal Indian Bigha" factor; explicitly qualify regional units (`UP/NCR Pucca Bigha = 27,225 sq.ft.`, `Rajasthan Pucca Bigha`, `Punjab/Haryana Marla & Kanal`, `West Bengal Katha`, `Maharashtra/Gujarat Guntha`, `South India Cent & Ground`).
- **Property25 Brand Restraint:** Apply the locked palette (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`), warm ivory canvas, crisp bordered surfaces, and subtle elevation instead of SaaS gradients or decorative clutter.

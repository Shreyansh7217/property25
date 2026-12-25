# 08 — Rental Yield Calculation Contract

Authoritative implementation: `calculateDetailedRentalYield()` in [`src/lib/calculators/area-and-yield-engine.ts`](../../../src/lib/calculators/area-and-yield-engine.ts), rendered by [`RentalYieldCalculatorClient`](../../../src/components/calculators/area-and-yield-clients.tsx).

## Gross vs Unlevered Net Rental Yield Formulas
Let:
- $V$ = Property purchase price in INR (`> 0`)
- $M$ = Expected monthly rental income in INR (`>= 0`)
- $v$ = Vacancy assumption in months/year (`0` to `11.5`)
- $C_{\text{maint}}$ = Annual society/landlord maintenance expenses (`>= 0`)
- $C_{\text{other}}$ = Annual municipal property tax, insurance, repairs & other operating costs (`>= 0`)
- $A$ = Optional acquisition costs (stamp duty, registration, brokerage)

### Gross Rental Yield
$$\text{Gross Annual Rent} = M \times 12$$
$$\text{Gross Rental Yield (\%)} = \frac{\text{Gross Annual Rent}}{V} \times 100$$

### Unlevered Net Operating Income (NOI) & Net Rental Yield
$$\text{Effective Annual Rent} = M \times (12 - v)$$
$$\text{Annual Operating Expenses} = C_{\text{maint}} + C_{\text{other}}$$
$$\text{NOI} = \text{Effective Annual Rent} - \text{Annual Operating Expenses}$$
$$\text{Denominator} = \begin{cases} V + A & \text{if acquisition costs included} \\ V & \text{otherwise} \end{cases}$$
$$\text{Net Rental Yield (\%)} = \frac{\text{NOI}}{\text{Denominator}} \times 100$$

## Safeguards & Non-Promotional Presentation
- **Vacancy counted once only** via occupied months (`12 - v`).
- **Home loan EMI / principal repayment is NEVER subtracted** as an operating expense (explicitly disclosed in the Transparent Assumptions Panel).
- **Negative NOI handled honestly:** When operating expenses exceed effective rent, negative percentage and negative INR NOI display clearly alongside a `"Negative Operating Cash Flow"` advisory (`illustrativePaybackYears = null`).
- **Zero Arbitrary Investment Grading:** Positive net rental yield uses neutral **Slate Blue (`#2F4A64`)** — never arbitrary green "good investment" badges.
- **Canonical Benchmark Verified:** `₹80,00,000` purchase price + `₹30,000/mo` rent → `₹3,60,000` annual rent → `4.5%` gross yield (**EXACT** in Vitest & Playwright).

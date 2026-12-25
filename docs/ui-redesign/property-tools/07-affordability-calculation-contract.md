# 07 — Affordability Calculation Contract

Authoritative implementation: `calculateDetailedAffordability()` in [`src/lib/calculators/emi-and-loan-engine.ts`](../../../src/lib/calculators/emi-and-loan-engine.ts), rendered by [`AffordabilityCalculatorClient`](../../../src/components/calculators/affordability-and-downpayment-clients.tsx).

## Mathematical Model
Let:
- $I$ = Monthly household income (user selects `TAKE_HOME` or `GROSS`)
- $D$ = Existing monthly debt EMIs
- $E$ = Optional other fixed monthly household expenses
- $\rho$ = User-adjustable comfortable housing + debt obligation ratio (`10%`–`70%`, default illustrative `45%`)
- $DP$ = Available down payment in INR
- $r = R / 1200$, $n = \text{years} \times 12$

### Step 1 — Estimated Affordable Monthly EMI
$$\text{EMI}_{\text{formula}} = \max\!\left(0,\; I \times \frac{\rho}{100} - D\right)$$
$$\text{DisposableCap} = \max(0,\; I - D - E)$$
$$\text{EMI}_{\text{affordable}} = \min(\text{EMI}_{\text{formula}},\; \text{DisposableCap})$$
*(If user sets an explicit optional Manual Comfortable Monthly EMI Cap, that cap is applied transparently.)*

### Step 2 — Inverse Reducing-Balance Loan Capacity
- For $r > 0$:
  $$P_{\text{loan}} = \text{EMI}_{\text{affordable}} \times \frac{1 - (1 + r)^{-n}}{r}$$
- For $r = 0$:
  $$P_{\text{loan}} = \text{EMI}_{\text{affordable}} \times n$$

### Step 3 — Indicative Property Budget
$$\text{Budget} = P_{\text{loan}} + DP$$

## Privacy & Discovery Contracts
1. **No Approval Guarantee:** Prominently displays `"Not a Loan Approval Guarantee"` and transparent numerator/denominator breakdown (`Proposed Home EMI + Existing Debt EMIs` ÷ `Monthly Take-Home / Gross Income`).
2. **Privacy-First Local Execution:** `allowShareLink={false}` ensures personal income, existing debt EMIs, and fixed expenses are NEVER encoded into shareable URLs or transmitted to backend servers.
3. **Canonical Property Discovery Mapping:** `"Explore Properties up to ₹..."` maps directly to `/properties?purpose=buy&maxPrice=<Math.round(Budget)>` without transmitting income or debt parameters.

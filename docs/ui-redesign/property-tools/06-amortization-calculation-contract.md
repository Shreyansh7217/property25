# 06 — Amortization & Prepayment Calculation Contract

Authoritative implementation: `calculateDetailedEmi()`, `aggregateMonthlyToYearly()`, and `calculateLoanPrepayment()` in [`src/lib/calculators/emi-and-loan-engine.ts`](../../../src/lib/calculators/emi-and-loan-engine.ts).

## Monthly Reducing-Balance Recurrence
For each month $m \in \{1, \dots, n\}$:
1. $\text{OpeningBalance}_m = B_{m-1}$ (where $B_0 = P$).
2. $\text{Interest}_m = 0$ if $r = 0$, else $\text{OpeningBalance}_m \times r$.
3. If $m < n$:
   - $\text{PrincipalPaid}_m = \min(\text{OpeningBalance}_m, \max(0, \text{EMI}_{\text{exact}} - \text{Interest}_m))$
   - $\text{Payment}_m = \text{PrincipalPaid}_m + \text{Interest}_m$
   - $B_m = \max(0, \text{OpeningBalance}_m - \text{PrincipalPaid}_m)$
4. On final instalment ($m = n$):
   - $\text{PrincipalPaid}_n = \text{OpeningBalance}_n$
   - $\text{Payment}_n = \text{PrincipalPaid}_n + \text{Interest}_n$
   - $B_n = 0$ (exact zero-balance settlement; never drifts negative from floating-point residuals).

## Yearly Aggregation & Table Schema
Each yearly row aggregates its constituent monthly rows (`1..12` months per year):
- **Columns displayed in UI (`emi-calculator-client.tsx`):** `Period | Opening Balance | Total Payment | Principal Paid | Interest Paid | Closing Balance`.
- Progressive disclosure shows first 6 years by default with `"Show All N Years"` toggle and interactive row expansion (`aria-expanded`) revealing exact month-by-month rows (and optional calendar labels like `Jan 2027` when First EMI Month is selected).

## Part-Prepayment Simulation (`calculateLoanPrepayment`)
Supports both one-time lump-sum prepayments at month $k$ and optional recurring extra monthly principal payments:
- **`REDUCE_TENURE`:** Keeps monthly EMI constant; terminates loop cleanly as soon as $B_m \le 0.01$ with zero post-payoff interest.
- **`REDUCE_EMI`:** Recomputes $\text{EMI} = \text{computeRawMonthlyEmi}(B_m, R, n - m)$ for remaining tenure.
- Explicitly discloses zero prepayment penalty assumption and advises confirming bank-specific foreclosure / part-prepayment policies.

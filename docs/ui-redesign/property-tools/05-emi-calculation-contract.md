# 05 — EMI Calculation Contract

Authoritative implementation: `computeRawMonthlyEmi()` and `calculateDetailedEmi()` in [`src/lib/calculators/emi-and-loan-engine.ts`](../../../src/lib/calculators/emi-and-loan-engine.ts).

## Mathematical Formula (Fixed Nominal Annual Rate, Monthly Reducing Balance)
Let:
- $P$ = Loan principal in INR (`₹10,000` to `₹1,000 Cr` in UI; `> 0` in engine)
- $R$ = Nominal annual interest rate in percent (`0%` to `40%`)
- $r = R / 1200$ (monthly interest rate)
- $n$ = Total monthly instalments (`years × 12` or `months`, `1` to `480`)

### Positive Interest Rate ($r > 0$)
Numerically stable algebraically equivalent form (avoids overflow for large $n$):
$$\text{EMI} = \frac{P \times r}{1 - (1 + r)^{-n}} = \frac{P \times r \times (1 + r)^n}{(1 + r)^n - 1}$$

### Zero Interest Rate ($r = 0$)
$$\text{EMI} = \frac{P}{n}$$

### Totals & Shares
- $\text{Total Repayment} = \sum_{m=1}^{n} \text{Payment}_m$ (with exact final-instalment balance settlement)
- $\text{Total Interest} = \text{Total Repayment} - P$
- Internal IEEE-754 floating-point precision is preserved through every monthly iteration; values are rounded to nearest rupee only for display output.

## Independently Verified Benchmarks
| Principal | Rate | Tenure | Expected Monthly EMI | Engine Output | Total Interest | Closing Balance |
|---:|---:|---|---:|---:|---:|---:|
| `₹50,00,000` | `8.5%` | `20 years` (`240 mos`) | `₹43,391` | `₹43,391` (**EXACT**) | `₹54,13,879` | `₹0` |
| `₹75,00,000` | `8.5%` | `20 years` (`240 mos`) | `₹65,087` | `₹65,087` (**EXACT**) | `₹81,20,818` | `₹0` |
| `₹50,00,000` | `8.4%` | `20 years` (`240 mos`) | `₹43,075` | `₹43,075` (**EXACT**) | `₹53,38,022` | `₹0` |
| `₹12,00,000` | `0%` | `10 years` (`120 mos`) | `₹10,000` | `₹10,000` (**EXACT**) | `₹0` | `₹0` |
| `₹1,00,000` | `12%` | `12 months` | `₹8,885` | `₹8,885` (**EXACT**) | `₹6,619` | `₹0` |

## Explicit Disclosures
- Clearly labeled as a **fixed nominal annual rate** assumption on a monthly reducing balance.
- Explicitly discloses that real-world floating-rate resets, bank processing fees, stamp duty, and credit-linked insurance are excluded and that estimates are not lender quotes or loan approvals.

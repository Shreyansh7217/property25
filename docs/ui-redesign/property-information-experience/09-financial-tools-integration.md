# 09 — Financial Tools & Inline EMI Calculator Integration

**Phase:** Super Master Prompt 18/50

---

## 1. Financial Information Clarity (`src/components/property/detail/property-price-area-breakdown.tsx`)

- Clearly distinguishes charge cadence & refundability:
  - **Sale listings:** `Asking Price (One-time)`, `Rate per Sq.Ft. (Carpet/Built-up/Plot basis)`, `Maintenance (Monthly)`.
  - **Rental / PG listings:** `Monthly Rent (Recurring)`, `Security Deposit (Refundable)`, `Maintenance (Monthly)`.
- Unknown/unpopulated charges are strictly omitted (never rendered as `₹0`).
- Preserves transparent exclusion notice noting stamp duty, registration, GST, and brokerage are separate unless explicitly specified.

---

## 2. Inline Interactive EMI Calculator (`src/components/property/detail/property-emi-calculator.tsx`)

- **Scope:** Rendered strictly on purchase/sale listings with `property.price > 0` (completely omitted on Rent & PG listings).
- **Verified Engine:** Calls Property25's deterministic `calculateDetailedEmi()` (`src/lib/calculators/emi-and-loan-engine.ts`) implementing:
  - Fixed-rate reducing-balance formula: $\text{EMI} = \frac{P \cdot r \cdot (1+r)^n}{(1+r)^n - 1}$, with exact $r = 0 \Rightarrow \frac{P}{n}$ handling.
- **Verified Empirical Validation Results:**
  - Unit check (`₹1 Cr` property, `20%` down → `₹80 L` principal, `8.5%`, `20 yrs`): **`₹69,426 / mo`** (exact!).
  - `0%` interest check (`₹80 L` principal, `0%`, `10 yrs` = `120` months): **`₹66,667 / mo`** (exact!).
  - Live browser check (`Lodha World Towers`, `₹14.85 Cr`, `20%` down → `₹11.88 Cr` principal):
    - `8.5%`, `20 yrs` → **`₹10,30,974 / mo`** (`48%` Principal / `52%` Interest, `₹24.74 Cr` total repayment).
    - `0%`, `10 yrs` → **`₹9,90,000 / mo`** (`₹11.88 Cr ÷ 120` exact!).
    - Invalid rate `55%` → Displays accessible `role="alert"` validation message (`Annual interest rate must be between 0% and 30%.`), zero `NaN`/`Infinity`.
    - Live interaction latency measured in Playwright: **`29 ms`** (`<= 200 ms` INP budget).
- **Dual Accessible Controls:** Every input (`Down Payment %`, `Assumed Interest Rate % p.a.`, `Loan Tenure Years`) supports BOTH exact keyboard numeric `<input>` entry AND Property25's accessible Radix `<Slider>`, plus a one-click `Reset` action and deep-link CTA to `/resources/emi-calculator?...`.

---

## 3. Contextual Property Tools Integration

- **Sale Residential / Commercial:** Full Amortization & EMI Calculator, Buying Cost & Stamp Duty, Down Payment Calculator, Area Converter, Compare (`/compare?add=[slug]`).
- **Plots / Land:** Full Amortization & EMI Calculator, Buying Cost, Area Converter (with acre support), Compare.
- **Rentals / PG:** Rental Yield Calculator (prefilled with monthly rent & maintenance), Area Converter, Compare.

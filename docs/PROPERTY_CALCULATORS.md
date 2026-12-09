# Property Calculators Architecture (`src/lib/calculators/property-calculators.ts`)

## 1. Core Architectural Rule
All financial and land-unit formulas reside in pure, unit-tested TypeScript functions (`src/lib/calculators/property-calculators.ts`) and never execute dynamic code from CMS strings.

## 2. Implemented Calculators
1. **Home Loan EMI Calculator (`/resources/emi-calculator` — `calculatePropertyEmi`)**:
   - Standard monthly reducing-balance formula:
     $$\text{EMI} = \frac{P \cdot r \cdot (1+r)^n}{(1+r)^n - 1}$$
   - Safely handles `r = 0` (`EMI = P / n`) and computes the full year-by-year amortization schedule (`openingBalanceInr`, `principalPaidInr`, `interestPaidInr`, `closingBalanceInr`).
2. **Affordability Calculator (`/resources/affordability-calculator` — `calculatePropertyAffordability`)**:
   - Computes maximum recommended monthly EMI from net household income, FOIR percentage (default `45%`), and existing monthly EMIs, then derives eligible loan principal and total property budget (`eligibleLoanPrincipalInr + downPaymentInr`).
3. **Indian Land & Property Area Converter (`/resources/area-converter` — `convertPropertyArea`)**:
   - Supports pan-India units (`SQFT`, `SQM`, `SQYD`, `ACRE`, `HECTARE`) and regional Indian units (`GUNTHA`, `GROUND`, `CENT`) plus state-explicit Bigha definitions (`BIGHA_UP_NCR_PUCCA` = `27,225 sq.ft`, `BIGHA_RAJASTHAN_PUCCA` = `27,225 sq.ft`, `BIGHA_WEST_BENGAL` = `14,400 sq.ft`, `BIGHA_HIMACHAL_UTTARAKHAND` = `8,712 sq.ft`) with a prominent regional verification disclaimer.
4. **Gross & Net Rental Yield Calculator (`/resources/rental-yield-calculator` — `calculateRentalYield`)**:
   - Computes gross annual rent, vacancy-adjusted effective annual rent, net annual rent after maintenance/tax expenses, gross yield %, net yield %, and illustrative payback years.

# 01 — Existing Property Tools Audit

## Actual Supported Calculator & Utility Inventory (`8` Live Tools + Redirects)
Audited all routes, calculation engines, and UI components under `src/app/(public)/resources/`, `src/app/(public)/tools/`, `src/lib/calculators/`, and `src/components/calculators/` prior to Phase 23 implementation.

| # | Tool Name | Canonical Route | Legacy Redirect | Calculation Engine | Default Illustrative Inputs | Remote API Needed? |
|---|---|---|---|---|---|---|
| 1 | Home Loan EMI, Amortization & Prepayment Calculator | `/resources/emi-calculator` | `/tools/emi-calculator` | `calculateDetailedEmi`, `calculateLoanPrepayment` (`emi-and-loan-engine.ts`) | `₹75,00,000`, `8.5%`, `20 yrs` (+ 1-click `₹50 L` preset → `₹43,391/mo`) | No (deterministic local) |
| 2 | Property Affordability & Budget Planner | `/resources/affordability-calculator` | `/tools/affordability-calculator` | `calculateDetailedAffordability` (`emi-and-loan-engine.ts`) | `₹2,00,000/mo` Take-Home, `₹15,000` EMIs, `₹25,00,000` DP, `8.5%`, `20 yrs`, `45%` ratio | No (privacy-first local) |
| 3 | Gross & Net Rental Yield Calculator | `/resources/rental-yield-calculator` | `/tools/rental-yield-calculator` | `calculateDetailedRentalYield` (`area-and-yield-engine.ts`) | `₹1,20,00,000` price, `₹42,000/mo` rent, `₹48,000` maint, `₹12,000` tax/other, `1 mo` vacancy | No (deterministic local) |
| 4 | Indian Property Area Converter & Price-per-Area | `/resources/area-converter` | `/tools/area-converter` | `convertExtendedPropertyArea`, `calculatePricePerArea` (`area-and-yield-engine.ts`) | `1,200 sq.ft.` → `sq.m.`, `₹1,20,00,000` Carpet Area (`₹10,000/sq.ft.`) | No (deterministic local) |
| 5 | Down Payment & LTV Planner | `/resources/down-payment-calculator` | `/tools/down-payment-calculator` | `calculateDownPaymentPlan` (`emi-and-loan-engine.ts`) | `₹1,00,00,000`, `20%` (`₹20,00,000`), `8.5%`, `20 yrs` | No (deterministic local) |
| 6 | State Stamp Duty & Registration Estimator | `/resources/stamp-duty-calculator` | `/tools/stamp-duty-calculator` | `calculateStampDutyAndRegistration` (`stamp-duty-rules.ts`) + `/api/calculators/stamp-duty/estimate` | Karnataka Urban, `₹1,00,00,000`, Male, Residential (`₹7,60,000`) | Preserved (`3` verified official states: MH, KA, DL; unverified states honestly blocked with optional manual entry) |
| 7 | Complete Property Buying Cost Breakdown | `/resources/buying-cost-calculator` | `/tools/buying-cost-calculator` | `calculatePropertyBuyingCost` (`stamp-duty-rules.ts`) | `₹1,00,00,000`, verified state rule + brokerage/GST/fees | No (pure rule engine) |
| 8 | Home Loan Offer Comparison Workspace | `/resources/home-loan-comparison` | `/tools/home-loan-comparison` | `compareHomeLoanOffers` (`emi-and-loan-engine.ts`) | `2–4` user-entered offers (`Offer A` 20 yrs @ 8.5% vs `Offer B` 25 yrs @ 8.65%) | No (manual offers only) |

## Pre-Phase 23 Defects Identified in Audit
1. **Broken Crushed Hero Layout:** `EditorialPageHero` placed 9 `CalculatorNavPills` horizontally beside the H1, crushing calculator titles onto 5–6 narrow lines (`~240px` tall) and pushing tools below the fold.
2. **Legacy Burgundy Text Bleed:** Pre-Prompt-04 `text-primary` classes rendered form labels, editable numeric values, table cells, and headings in Burgundy instead of Deep Slate (`#1E2936`).
3. **Off-Brand Rainbow Charts & Arbitrary Green Yield:** EMI/Affordability donuts used `#2563EB` and `#D97706`; Rental Yield colored positive net yield bright emerald green (`text-emerald-300`); Loan Balance Curve used `#6B1D2F` and `#2563EB`.
4. **Clunky Dark `bg-inverse` Slabs & Native Range Sliders:** Every calculator result panel used a heavy dark slate banner and native `<input type="range">` instead of Property25 warm Ivory Creme / White surfaces and Radix `<Slider>`.
5. **Area Converter Swap Drift Bug:** `handleSwap` swapped `fromUnit` and `toUnit` without updating source value to preserve physical area.
6. **Missing Amortization `Opening Balance` Column & Annual Principal/Interest Visualization.**
7. **Affordability CTA Route:** Linked to `/search?intent=buy&maxPrice=...` instead of canonical `/properties?purpose=buy&maxPrice=...`.

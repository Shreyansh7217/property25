# 11 — Pricing & Area Unit Contracts

## Pricing Accuracy Contract
All monetary presentation across commercial, industrial, coworking, and land surfaces is governed by `isRecurringLeaseOrRentListing()` (`src/lib/marketplace/category-capabilities.ts`) and `PriceDisplay` (`src/components/property/price-display.tsx`):

| Scenario | Primary Display | Secondary Rate Display | Finance Widget |
|---|---|---|---|
| Commercial / Land Sale (`BUY`, `amountInr > 0`) | Formatted INR (`₹4.25 Cr`, `₹85 L`) | `₹X,XXX / sq.ft.` (or explicit `areaBasisLabel`) | EMI Estimator available |
| Commercial / Coworking / Land Lease or Rent (`LEASE` / `RENT`, `amountInr > 0`) | Formatted INR + `/ month` (`₹2.45 L / month`) | `₹XX / sq.ft. / mo` | **EMI Estimator hidden**; Lease Terms shown |
| Undisclosed / Zero Price (`amountInr <= 0`) | `Price on Request` | Omitted | Omitted |

### What Is Strictly Prohibited (Enforced in Code & Tests)
- Never fabricates rental yield percentages, guaranteed ROI, or land appreciation projections.
- Never classifies a `COMMERCIAL` listing with `listingPurposeCode === "LEASE"` as an outright sale.
- Never displays `₹0` or `NaN` when pricing is absent.

## Verified Area Unit Mathematical Contract
Powered strictly by `EXTENDED_AREA_UNITS_CATALOG` in [`src/lib/calculators/area-and-yield-engine.ts`](../../../src/lib/calculators/area-and-yield-engine.ts) and surfaced via [`LandAreaQuickConverter`](../../../src/components/discovery/land-area-quick-converter.tsx):

| Unit Code | Display Name | Exact Conversion Factor (to Sq.Ft.) | Scope / Regional Qualification |
|---|---|---:|---|
| `SQFT` | Square Feet (`sq.ft.`) | `1` | Standard pan-India |
| `SQYD` | Square Yards / Gaj (`sq.yd.`) | `9` (exact) | Standard pan-India (`1 Acre = 4,840 sq.yd.`) |
| `SQM` | Square Meters (`sq.m.`) | `10.7639104167` (`1 / 0.09290304`) | Standard international / metric |
| `ACRE` | Acre | `43,560` (exact) | Standard pan-India |
| `HECTARE` | Hectare | `107,639.104167` (`10,000 sq.m.`) | Standard metric |
| `GUNTHA` | Guntha / Gunta | `1,089` (`1/40 Acre`) | Regional: Maharashtra, Gujarat, Karnataka, AP, Telangana |
| `GROUND` | Ground | `2,400` | Regional: Tamil Nadu / Chennai |
| `CENT` | Cent | `435.6` (`1/100 Acre`) | Regional: Kerala, Tamil Nadu, Karnataka, AP |
| `MARLA_PUNJAB_HARYANA` | Marla (Punjab / Haryana) | `272.25` | Regional: Punjab & Haryana standard |
| `KANAL_PUNJAB_HARYANA` | Kanal (Punjab / Haryana) | `5,445` (`20 Marla = 1/8 Acre`) | Regional: Punjab & Haryana standard |
| `KATHA_WEST_BENGAL` | Katha (West Bengal) | `720` | Regional: West Bengal (`varies in Bihar/Assam`) |
| `BIGHA_UP_NCR_PUCCA` | Pucca Bigha (UP / NCR) | `27,225` | Regional: Western UP / NCR Pucca standard |
| `BIGHA_RAJASTHAN_PUCCA` | Pucca Bigha (Rajasthan) | `27,225` | Regional: Rajasthan Pucca standard |

### Live Browser & Unit Validation Results
- `43,560 sq.ft.` → `1 Acre` (**PASS** in Playwright & Vitest)
- `1 Acre` → `4,840 sq.yd.` (**PASS** in Playwright & Vitest)
- `1 UP/NCR Pucca Bigha` → `27,225 sq.ft.` + visible regional disclaimer banner (**PASS** in Playwright & Vitest)

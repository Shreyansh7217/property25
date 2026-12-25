# 21 — Property Tools Integration

**Routes & Components:**
- New owner workspace hub: `/dashboard/owner/tools` (`src/app/dashboard/owner/tools/page.tsx` + `src/components/owner/owner-tools-hub.tsx` + `src/app/dashboard/owner/tools/loading.tsx`)
- Navigation link: `Property Tools` inside `Listing Plan` sidebar section (`owner-navigation-config.ts` & `owner-shell.tsx`)
- Prefill helper: `buildOwnerToolHref` in `src/components/owner/owner-analytics-helpers.ts` (compatible with Prompt 23's `parseCalculatorPrefillParams` in `src/lib/calculators/prefill-params.ts`)

## 1. Six Verified Prompt 23 Calculators Integrated

| Tool | Target Public Route | Property Prefill Query Params Supported |
| --- | --- | --- |
| Rental Yield Calculator | `/resources/rental-yield-calculator` | `price`, `title`, `slug`, `ref` (or `monthlyRent` for `RENT`/`LEASE` listings) |
| Home Loan EMI Calculator | `/resources/emi-calculator` | `price`, `title`, `slug`, `ref` |
| Land Area Converter | `/resources/area-converter` | `title`, `slug`, `ref` |
| Buyer Affordability Calculator | `/resources/affordability-calculator` | `price`, `title`, `slug`, `ref` |
| Stamp Duty & Registration | `/resources/stamp-duty-calculator` | `price`, `title`, `slug`, `ref` |
| Total Buying Cost Estimator | `/resources/buying-cost-calculator` | `price`, `title`, `slug`, `ref` |

## 2. Optional One-Click Property Prefill & Honest Boundaries

- Owners with 1+ properties can select any property from the **Optional Property Prefill** dropdown (`Start with blank calculator inputs` or any listed property).
- Selecting a property displays a calm context strip (`Prefilling from: <Title> · <Locality>, <City> · <Price>`) and updates all calculator links to `"Open with Property Price"` with URL-encoded query parameters.
- Explicit disclaimer clarifies: *"Calculator runs do not alter your saved listing details or record earned income."*
- **Automated Property Valuation (AVM) Honesty Card:** Because `/market-intelligence/valuation` is hard-locked server-side (`notFound()`), `OwnerToolsHub` includes a clear disclosure card stating that automated AI valuation is not currently active on Property25 and recommending registered valuers / official circle-rate schedules.

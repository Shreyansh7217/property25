# 16 — Performance Report

## Production Next.js Bundle Footprint (`npm run build`)
Shared client runtime across all routes: **`103 kB`** (`First Load JS shared by all`). Zero external chart libraries (`recharts`/`chart.js`) added.

| Route | Route JS Size | First Load JS | Rendering Mode |
|---|---:|---:|---|
| `/resources` | `5.05 kB` | `120 kB` | Dynamic SSR (`ƒ`) |
| `/resources/emi-calculator` | `6.84 kB` | `150 kB` | Dynamic SSR (`ƒ`) |
| `/resources/affordability-calculator` | `201 B` | `149 kB` | Dynamic SSR (`ƒ`) |
| `/resources/rental-yield-calculator` | `198 B` | `150 kB` | Dynamic SSR (`ƒ`) |
| `/resources/area-converter` | `197 B` | `150 kB` | Dynamic SSR (`ƒ`) |
| `/resources/stamp-duty-calculator` | `198 B` | `151 kB` | Dynamic SSR (`ƒ`) |
| `/resources/buying-cost-calculator` | `198 B` | `151 kB` | Dynamic SSR (`ƒ`) |
| `/resources/down-payment-calculator` | `200 B` | `149 kB` | Dynamic SSR (`ƒ`) |
| `/resources/home-loan-comparison` | `4.89 kB` | `148 kB` | Dynamic SSR (`ƒ`) |

*(Note: `/resources` shrank from `5.95 kB` / `125 kB` before Phase 23 down to `5.05 kB` / `120 kB` after redesign, and does not eagerly bundle any chart code.)*

## Measured Local Production Runtime Timings (`next start -p 3098`, Pass 3)
Laboratory measurements captured via Playwright Navigation & Paint Timing APIs (`docs/ui-redesign/property-tools/screenshots/final/qa-report.json`; real-user field CrUX metrics depend on production deployment traffic):

| Route | TTFB | FCP | DOMContentLoaded | Full Load |
|---|---:|---:|---:|---:|
| `/resources` | `69 ms` | `260 ms` | `162 ms` | `216 ms` |
| `/resources/emi-calculator` | `81 ms` | `116 ms` | `118 ms` | `163 ms` |
| `/resources/affordability-calculator` | `73 ms` | `132 ms` | `123 ms` | `176 ms` |
| `/resources/rental-yield-calculator` | `111 ms` | `164 ms` | `127 ms` | `199 ms` |
| `/resources/area-converter` | `79 ms` | `132 ms` | `96 ms` | `169 ms` |
| `/resources/stamp-duty-calculator` | `81 ms` | `136 ms` | `97 ms` | `173 ms` |
| `/resources/buying-cost-calculator` | `77 ms` | `128 ms` | `92 ms` | `165 ms` |
| `/resources/down-payment-calculator` | `130 ms` | `180 ms` | `171 ms` | `215 ms` |
| `/resources/home-loan-comparison` | `70 ms` | `120 ms` | `113 ms` | `157 ms` |

## Runtime Responsiveness & Stability
- **Instantaneous Local Calculations:** All 8 deterministic tools execute purely inside memoized `React.useMemo` blocks (`< 1 ms` per keystroke/slider tick) with zero network requests and zero artificial calculation spinners.
- **Zero Layout Shifts:** Fixed SVG `viewBox` dimensions (`176×176` / `196×196` donut, `h-48` balance curve, `h-40` stacked bars), `tabular-nums`, and layout-matched `CalculatorSkeleton` prevent visual shifts during navigation and live scrubbing.

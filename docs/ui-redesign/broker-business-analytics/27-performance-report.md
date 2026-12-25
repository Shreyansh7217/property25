# 27 — Performance Report

## 1. Production Build & Bundle Telemetry (`next build`, Next.js 15.5.29)
- **Compilation Time:** `29.3s` (0 TypeScript errors, 0 ESLint errors/warnings, `40/40` static routes generated).
- **Zero Added Chart Packages:** `0` new npm dependencies added (no Recharts, Chart.js, ECharts, or Victory bloat).

| Route | Route JS Size | First Load JS | Shared Base | Notes |
|---|---|---|---|---|
| `/dashboard/broker/analytics` | **`3.11 kB`** | **`202 kB`** | `103 kB` | Custom semantic SVG charts + Metric Dictionary + Sheet + Popover |
| `/dashboard/broker/views` | **`3.11 kB`** | **`202 kB`** | `103 kB` | Direct alias re-export; identical lightweight bundle |
| `/dashboard/broker/properties/[id]/analytics` | **`1.73 kB`** | **`124 kB`** | `103 kB` | Per-property drill-down target |
| `/api/broker/analytics` | `1.11 kB` | `104 kB` | `103 kB` | Preserved unchanged |
| `/api/broker/crm-analytics` | `1.11 kB` | `104 kB` | `103 kB` | Preserved unchanged |

*(Comparison benchmark: `/dashboard/broker/leads` is `237 kB` First Load JS and `/properties` is `292 kB` — Business Analytics sits 35 kB lighter than Lead CRM despite housing 4 interactive visualizations.)*

## 2. Runtime & Network Optimizations
1. **Parallel Server Hydration (`Promise.all`):** `page.tsx` fetches Prisma property analytics, Prisma CRM analytics, and optional MongoDB `ListingOrder` expenditure concurrently — zero request waterfalls.
2. **Zero Extra Requests on Expenditure Window Switch:** `loadOptionalBrokerExpenditureByRange()` computes `7D`, `30D`, and `90D` expenditure summaries in one lightweight MongoDB projection during SSR, making commercial spend range updates instantaneous (`0 ms`).
3. **Race-Safe Client Synchronization:** Rapid clicks across `7D / 30D / 90D / Refresh` abort in-flight requests via `AbortController` and discard superseded promises via monotonic `reqSeqRef`.
4. **Immediate Route Loading Feedback:** Added layout-matched `loading.tsx` skeletons for both `/dashboard/broker/analytics` and `/dashboard/broker/views` with zero layout shift.
5. **Graceful Optional Store Degradation:** MongoDB expenditure lookup is isolated inside `try/catch`, preventing slow/unavailable secondary databases from blocking core Prisma analytics rendering.

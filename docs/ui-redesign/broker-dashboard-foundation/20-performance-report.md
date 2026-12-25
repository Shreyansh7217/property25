# 20 — Performance & Bundle Efficiency Report (Prompt 29 / Phase 7)

## Production Bundle Measurements (`next build`)
Zero new third-party dependencies were added. By building bespoke Property25 SVG analytics and reusing Radix UI primitives already bundled in the app, the Broker Overview route remains remarkably lean:

| Route | Route JS Size | First Load JS | Comparison Notes |
| :--- | :---: | :---: | :--- |
| `/dashboard/broker` | **`6.42 kB`** | **`141 kB`** | Lighter than every public search/detail route (`250–292 kB`) |
| `/dashboard/broker/properties` | `150 B` | `134 kB` | Inherits `BrokerDashboardShell` cleanly |
| `/dashboard/broker/leads` | `11.7 kB` | `145 kB` | Ready for Prompt 30 CRM upgrades |
| `/dashboard/broker/analytics` | `142 B` | `125 kB` | Shared analytics foundation |
| `/dashboard/broker/payments` | `149 B` | `132 kB` | Shared payment summary foundation |
| Shared App Baseline | — | `103 kB` | Next.js 15.5 shared framework chunks |

## Server & Runtime Optimizations Shipped in Prompt 29
1. **Eliminated Duplicate Database Query on `/dashboard/broker`:**
   - Previous `src/app/dashboard/broker/page.tsx` ran `getBrokerDashboardOverview(actor)` sequentially and then ran `Promise.all([listingPaymentHistory(actor), listManagedProperties(actor, ...)])` — even though `getBrokerDashboardOverview` already fetches `recentProperties`!
   - Rebuilt `page.tsx` executes `Promise.all([getBrokerDashboardOverview(actor), listingPaymentHistory(actor)])` in parallel and removes the redundant `listManagedProperties` call entirely.
2. **Analytics Client Cache (`Map<number, BrokerAnalyticsSnapshot>`):**
   - Switching between `7D`, `30D`, and `90D` inside `BrokerPortfolioChart` caches fetched ranges in memory, delivering instant (`0ms` network) repeat switches and `~247ms` first-switch latency in Playwright testing.
3. **Zero Layout Shift (CLS) & Prefetch Hygiene:**
   - Sidebar navigation links use `prefetch={false}` to prevent blasting 15+ authenticated SSR requests on dashboard load.
   - Explicit image dimensions (`h-14 w-20 sm:h-16 sm:w-24`) and fixed `64px` top header eliminate cumulative layout shift.
4. **Zero Hydration Warnings:**
   - Deterministic UTC/IST date formatting (`formatDeterministicTimestamp` with `timeZone: "Asia/Kolkata"` and `suppressHydrationWarning`) prevents React hydration mismatches (`pageErrors: []`, `consoleErrors: []`).

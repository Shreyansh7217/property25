# 21 — Performance & Production Bundle Report

## Production Build Results (`npm run build` — Next.js 15.5.29)
- **Compilation:** `✓ Compiled successfully in 38.8s` (`0` TypeScript errors, `0` ESLint warnings, `40/40` static pages generated).
- **Shared First Load JS (All Routes):** `103 kB` (`chunks/31255` `46.3 kB` + `chunks/4bd1b696` `54.2 kB` + other shared `2.83 kB`).
- **Edge Middleware:** `34.7 kB`.

## Exact Production First Load JS — Super Admin Core Routes

| Route | Route JS Size | First Load JS | Comparison vs Pre-Prompt 41 (`218 kB`) | Assessment |
|---|---|---|---|---|
| **`/admin`** *(Redesigned Executive Command Center)* | **`231 B`** | **`230 kB`** | `+12 kB` (adds full Executive Dashboard, pure-SVG Growth Chart, Distribution Tabs, 5-Col Moderation Table, Verification Queue, Commercial Ledger, ₹25 Offer, Transactions Table, Cities, Quick Actions & Shared Primitives) | **Excellent** (zero chart/table bloat) |
| `/admin/users` | `2.37 kB` | `222 kB` | Inherits upgraded `AdminShell` + single-row header | Excellent |
| `/admin/verifications` | `2.14 kB` | `222 kB` | Inherits upgraded `AdminShell` | Excellent |
| `/admin/payments` | `3.85 kB` | `224 kB` | Inherits upgraded `AdminShell` | Excellent |
| `/admin/leads/early-access` | `5.82 kB` | `226 kB` | Inherits upgraded `AdminShell` | Excellent |
| `/admin/audit-logs` | `3.10 kB` | `227 kB` | Inherits upgraded `AdminShell` | Excellent |
| `/admin/settings/features` | `6.32 kB` | `230 kB` | Inherits upgraded `AdminShell` | Excellent |
| `/admin/enquiries` | `239 B` | `249 kB` | Inherits upgraded `AdminShell` | Strong |
| `/admin/properties` | `239 B` | `255 kB` | Inherits upgraded `AdminShell` | Strong |

## Server Query & Runtime Optimizations Implemented
1. **Parallel Isolated Domain Fetching:** `getAdminExecutiveOverview()` executes all 8 independent domain buckets concurrently via `Promise.all` (Users, Properties/Projects/Cities, Verifications, Leads/Enquiries, Commercial Orders, ₹25 Early Access, Support/CMS, Audit Logs) — zero sequential waterfall delays.
2. **RBAC Query Short-Circuiting:** Unauthorized domains (e.g., Commercial Orders or Users for `MODERATOR`) resolve immediately to `null` without hitting MongoDB at all.
3. **Bounded Queries Everywhere:** History scans are bounded (`take: 1000–2500`), preview queues bounded (`take: 5–8`), and `/api/admin/command-search` bounded (`take: 5` per resource group).
4. **Zero Heavy Third-Party Runtime Additions:** Pure-React SVG chart (`AdminMarketplaceGrowthChart`) and lightweight typed `AdminDataTable` avoided adding `>80–150 kB` of chart/table library weight.
5. **No Prefetch Leakage & No Wasteful Polling:** Sidebar links use `prefetch={false}`, and Executive Dashboard refreshes strictly on route load, period switch, or explicit manual `Refresh`.

## Honest Measurement Boundary
- Bundle sizes (`230 kB` First Load JS), server compilation (`38.8s`), and Chromium layout stability (`0px` overflow across all 11 viewports) are measured lab/build outputs. Real-user production Field Core Web Vitals (CrUX LCP/INP/CLS) require live Vercel deployment traffic and are not fabricated here.

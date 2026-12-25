# 15 — Performance & Production Bundle Impact

## 1. Zero Public / Broker / Owner Bundle Leakage

All Super Admin registry metadata (`super-admin-core-panels.ts`, `super-admin-advanced-features.ts`, `super-admin-feature-registry.ts`), `AdminPanelIcon`, `AdminComingSoonDialog`, and `AdminFeatureRegistrySheet` are strictly scoped inside `/admin` (`src/components/admin/**` & `src/lib/admin/**`).

Measured from `next build` (Next.js `15.5.29`, zero errors, zero warnings):

| Route / Bundle | Page Size | First Load JS | Impact Assessment |
|---|---:|---:|---|
| Shared across all routes (`+ First Load JS shared by all`) | — | `103 kB` | **0 kB global inflation** |
| `/` (Public Homepage) | `14.2 kB` | `250 kB` | **0 kB impact** |
| `/dashboard/broker` (Broker OS) | `6.43 kB` | `150 kB` | **0 kB impact** |
| `/dashboard/owner` (Owner Dashboard) | `6.86 kB` | `172 kB` | **0 kB impact** |
| `/admin` (Super Admin Executive Dashboard) | `485 B` | `218 kB` | Cleanly holds full 174-module registry + Sheet + Dialog |
| `/admin/users` | `2.44 kB` | `217 kB` | Lightweight operational page |
| `/admin/payments` | `3.85 kB` | `218 kB` | Lightweight operational page |
| `/admin/system/performance` | `3.92 kB` | `218 kB` | Lightweight operational page |
| `/admin/audit-logs` | `3.15 kB` | `221 kB` | Lightweight operational page |
| `/admin/settings/features` | `6.37 kB` | `224 kB` | Lightweight operational page |
| `/admin/properties` | `236 B` | `250 kB` | Operational table & bulk tooling preserved |

## 2. Runtime & Interaction Performance Engineering

- **Zero Route Prefetch Storm:** Every operational `<Link>` inside the Super Admin sidebar and `AdminFeatureRegistrySheet` explicitly sets `prefetch={false}`, preventing Next.js from prefetching dozens of admin routes on sidebar expansion.
- **Collapsed-By-Default DOM Efficiency:** All 9 Core Platform groups, 12 Future Expansion groups, and 1 Administration group start collapsed (`expandedCategories = {}`), rendering only ~22 lightweight accordion headers on initial paint instead of 174 nested DOM nodes.
- **Single Mounted Modal & Sheet:** Only ONE `<AdminComingSoonDialog>` and ONE `<AdminFeatureRegistrySheet>` are mounted per `AdminShell` lifecycle; Radix portals mount dialog/sheet subtrees lazily only when `open === true`.
- **Zero Dynamic `lucide-react` Barrel Import:** `AdminPanelIcon` uses an explicit static map of the 90 verified Lucide icons (`optimizePackageImports` compatible), preserving strict tree-shaking.
- **Zero Network Overhead on Locked Clicks:** Verified `networkRequestsOnClick === 0` across all 6 Playwright dialog scenarios.
- **Memoized RBAC Computation:** `useMemo` caches `permissionContext`, `registryCounts`, and visible category buckets per actor role change.

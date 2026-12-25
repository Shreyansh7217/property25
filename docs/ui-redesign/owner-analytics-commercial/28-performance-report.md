# 28 — Performance & Bundle Size Report

**Measured From:** Production `next build` output & live `next start -H 127.0.0.1 -p 3041` TTFB probes.

## 1. Production Bundle Sizes (`next build`)

| Route | Route Bundle Size | First Load JS | Performance Assessment |
| --- | --- | --- | --- |
| `/dashboard/owner` (Overview) | `4.59 kB` | `172 kB` | Lean (shared `103 kB` runtime) |
| `/dashboard/owner/analytics` (New) | **`6.00 kB`** | **`167 kB`** | **Zero third-party chart library bloat** (custom accessible SVG chart) |
| `/dashboard/owner/properties/[id]/analytics` | **`1.83 kB`** | **`170 kB`** | Shares `OwnerAnalyticsChart` + helpers chunk cleanly |
| `/dashboard/owner/payments` | **`158 B`** | **`153 kB`** | Reuses shared commercial primitives with minimal route overhead |
| `/dashboard/owner/listing-checkout` | **`3.44 kB`** | **`139 kB`** | Razorpay script lazy-loaded ONLY on payment initiation |
| `/dashboard/owner/payments/[id]`, `payment-success`, `payment-failed` | **`3.46 kB`** | **`144 kB`** | Lightweight single-component outcome & detail views |
| `/dashboard/owner/tools` (New) | **`13.2 kB`** | **`129 kB`** | Ultra-fast hub linking to Prompt 23 calculators (`148–152 kB`) |

## 2. Live Server Response Latencies (`next start`)

- Unauthenticated owner dashboard auth guard redirects: **`18 ms – 37 ms`** (`analytics`: `33ms`, `payments`: `35ms`, `tools`: `19ms`, `listing-checkout`: `25ms`).
- Unauthenticated API auth guards (`/api/owner/analytics`, `/api/payments/history`, `/api/payments/[id]/receipt`): **`5 ms – 13 ms`**.
- Public financial calculators prefilled from Owner Tools Hub (`/resources/rental-yield-calculator`, `/resources/emi-calculator`, `/resources/area-converter`): **`100 ms – 102 ms`** TTFB (`200 OK`, `0` page errors).
- Server parallel data fetching (`Promise.all`) implemented on `/dashboard/owner/analytics` and `/dashboard/owner/payments` to eliminate sequential SSR waterfalls.
- Immediate route transition skeletons (`OwnerRouteSkeleton` with `analytics`, `payments`, `tools` variants) prevent blank layout flashes.

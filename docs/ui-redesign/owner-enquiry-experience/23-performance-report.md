# 23 — Performance Report

## 1. Production Bundle Size Analysis (`next build` — Next.js 15.5.29)

| Route | Page Size | First Load JS | Assessment |
| --- | --- | --- | --- |
| `/dashboard/owner/enquiries` | `4.95 kB` | `198 kB` | Lightweight; zero broker CRM imports; zero added calendar dependencies |
| `/dashboard/owner` | `4.59 kB` | `170 kB` | Unchanged lean footprint |
| `/dashboard/owner/properties` | `9.59 kB` | `181 kB` | Unchanged lean footprint |
| `/dashboard/owner/properties/[id]` | `10.6 kB` | `152 kB` | Unchanged lean footprint |
| Shared First Load JS | — | `103 kB` | Preserved across entire app |

## 2. Live Production Server Response Latency (`next start` on `127.0.0.1:3039`)
- `/dashboard/owner/enquiries` (auth redirect): `13.8ms`
- `/api/owner/enquiries` (auth guard): `7.8ms`
- `/login`: `67.0ms`
- `/projects`: `337.8ms`
- `/properties`: `1277.9ms`

## 3. Laboratory Browser Measurements (Playwright Dev Server — Non-Field Lab Baseline)
*Note: The figures below were captured against local `next dev` (unminified dev server with on-demand compilation), not real-user field telemetry (CrUX/RUM).*
- Warm desktop inbox (`1280×800`): `TTFB 221ms`, `FCP 324ms`, `DCL 264ms`.
- Warm tablet (`1024×768`): `TTFB 217ms`, `FCP 312ms`, `DCL 261ms`.
- Warm empty state (`1440×900`): `TTFB 145ms`, `FCP 220ms`, `DCL 188ms`.
- Warm Site Visits mobile agenda (`390×844`): `TTFB 445ms`, `FCP 688ms`, `DCL 1003ms`.
- Layout stability: Layout-matched `OwnerRouteSkeleton` prevents CLS jumps during route transitions; `next/image` fixed containers prevent image-load reflows.

## 4. Network & Render Efficiency
- **No Duplicate Requests / No Polling:** Fetches fire only on explicit owner filter, page, refresh, or mutation actions; `requestSeqRef` prevents stale response overwrites.
- **Zero Broker/Future Bloat:** `/dashboard/owner/enquiries` imports zero broker pipeline/Kanban/analytics modules and zero locked roadmap pages.

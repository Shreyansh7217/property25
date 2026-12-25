# 19 — Performance Report (Phase 28)

## Production Route Bundle Sizes (`next build` — Next.js 15.5.29)

| Route | Route JS Size | First Load JS | Assessment |
| --- | --- | --- | --- |
| `/dashboard/buyer/enquiries` | `2.53 kB` | `146 kB` | Lean — fast hydration |
| `/dashboard/notifications` | `5.97 kB` | `170 kB` | Lean — chronological grouping + zero external date library |
| `/dashboard/tenant` | `2.02 kB` | `184 kB` | Lean — full Customer Overview + `PropertyCard` preview |
| `/dashboard/buyer/saved-properties` | `2.47 kB` | `187 kB` | Lean — includes production `PropertyCard` + Saved Searches |
| `/compare` | `18.3 kB` | `197 kB` | Stable — lazy-loads map via `next/dynamic({ ssr: false })` |
| `/` (Public Homepage) | `13.8 kB` | `250 kB` | Negligible `+1 kB` delta (only `formatIndianPrice` in `SavedPropertiesControl`) |
| Shared JS by all | — | `103 kB` | Unchanged |

## Runtime & Network Optimizations

1. **Parallel Server Data Loading:** `/dashboard/buyer/saved-properties`, `/dashboard/buyer/enquiries`, and `RoleDashboard` execute all PostgreSQL queries via `Promise.all(...)` with zero sequential waterfalls.
2. **Duplicate Request Prevention & Cancellation:**
   - `SavedPropertiesView` guards concurrent removals per `propertyId` (`pendingRemovalsRef`).
   - `NotificationCenterWorkspace` and `GlobalNotificationBell` abort superseded in-flight requests via `AbortController`.
   - `GlobalNotificationBell` polls only when `document.visibilityState === "visible"` with exponential backoff on network errors, and synchronizes instantly via in-memory `CustomEvent` (`property25:notifications-sync`) with zero extra HTTP calls.
3. **Zero Third-Party Dependencies Added:** Criterion parsing, date grouping, IST formatting, and URL validation are implemented in ~200 lines of pure TypeScript.
4. **Layout Stability (CLS):** Cover thumbnails use fixed aspect/dimension frames (`h-16 w-20 sm:h-20 sm:w-28`), `SettingsListSkeleton` preserves vertical cadence during inbox refreshes, and images use `loading="lazy"`.

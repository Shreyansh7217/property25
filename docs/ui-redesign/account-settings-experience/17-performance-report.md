# 17 — Performance Report (Phase 27)

## Production First Load JS Bundle Audit (`next build`)

Measured directly from the compiled Next.js 15.5.29 production build output:

| Route | Route JS Size | First Load JS | Performance Assessment |
| --- | --- | --- | --- |
| `/dashboard/profile` | `7.6 kB` | `148 kB` | Lean — well under 150 kB total |
| `/dashboard/settings` | `809 B` | `150 kB` | Lean — shared primitives chunked cleanly |
| `/dashboard/sessions` | `7.88 kB` | `147 kB` | Lean — zero heavy UA parser dependency (`parseUserAgentSummary` is pure regex ~1.5 kB) |
| `/dashboard/settings/notifications` | `3.17 kB` | `148 kB` | Lean — single responsive grid matrix without duplicate DOM trees |
| `/forgot-password` | `168 B` | `199 kB` | Unchanged lean public recovery footprint |
| `/reset-password` | `168 B` | `199 kB` | Unchanged lean public reset footprint |
| `/verify-email` | `169 B` | `199 kB` | Unchanged lean public verify footprint |
| `/` (Public Homepage) | `13.8 kB` | `249 kB` | **0 B regression** — Phase 27 account modules never load on public browsing pages |
| Shared JS by all | — | `103 kB` | Stable |

## Architectural Performance Wins

1. **Zero Heavy Third-Party Dependencies Added:** Device/OS/browser classification (`parseUserAgentSummary`), password validation (`evaluatePasswordPolicy`), initials avatar (`getInitials`), and IST date formatting (`Intl.DateTimeFormat("en-IN")`) were implemented in lightweight zero-dependency TypeScript (`~240` lines total).
2. **Zero Duplicate Notification Controls:** Replacing a duplicated mobile-cards + desktop-table approach with a single CSS grid (`grid-cols-1 md:grid-cols-[minmax(0,1fr)_repeat(4,84px)]`) cut DOM node count in half on `/dashboard/settings/notifications` while keeping mobile overflow at `0px`.
3. **Zero Layout Shift (CLS) During Async Loads:** `SettingsListSkeleton` preserves vertical cadence during `GET /api/account/sessions` and `GET /api/account/privacy` fetches; Radix `AlertDialog` portals render outside document flow with zero layout shift.
4. **Scoped Server-First Rendering:** `/dashboard/profile`, `/dashboard/settings`, and `/dashboard/settings/notifications` hydrate initial user records directly from SSR (`getOwnAccount`, `getUserNotificationPreferences`), avoiding client waterfall flickers on initial render.
5. **Production Dead-Code Stripping:** `/design-system/showroom/account` dynamically imports its preview client only when `NODE_ENV === "development"` and immediately returns `notFound()` (`404`) in production.

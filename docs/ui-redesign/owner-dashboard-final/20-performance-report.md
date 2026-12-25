# 20 — Performance & Production Bundle Report

## Production Build Verification (`npm run build` — Next.js 15.5.29)
- **Build Result:** `✓ Compiled successfully in 31.4s` (0 TypeScript errors, 0 ESLint warnings, 40/40 static pages generated).
- **Shared First Load JS (All Routes):** `103 kB` (`chunks/31255` `46.3 kB` + `chunks/4bd1b696` `54.2 kB` + other shared `2.81 kB`).
- **Edge Middleware Size:** `34.7 kB`.

## Exact First Load JS Sizes — Complete Owner Dashboard Route Table

| Owner Route | Route JS Size | First Load JS | Delta vs Shared (`103 kB`) | Performance Grade |
|---|---|---|---|---|
| `/dashboard/owner/properties/new` (redirect) | `1.17 kB` | `104 kB` | `+1 kB` | Excellent |
| `/dashboard/owner/rentals` (gated `notFound`) | `137 B` | `122 kB` | `+19 kB` | Excellent |
| `/dashboard/owner/notifications` *(Prompt 40)* | `11.7 kB` | **`127 kB`** | `+24 kB` | Excellent |
| `/dashboard/owner/profile` *(Prompt 40)* | `8.66 kB` | **`129 kB`** | `+26 kB` | Excellent |
| `/dashboard/owner/settings` *(Prompt 40)* | `6.11 kB` | **`131 kB`** | `+28 kB` | Excellent |
| `/dashboard/owner/tools` *(Prompt 40)* | `11.4 kB` | **`131 kB`** | `+28 kB` | Excellent |
| `/dashboard/owner/listing-checkout` | `3.44 kB` | `139 kB` | `+36 kB` | Excellent |
| `/dashboard/owner/payments/[id]` | `3.46 kB` | `144 kB` | `+41 kB` | Excellent |
| `/dashboard/owner/payment-success` | `3.46 kB` | `144 kB` | `+41 kB` | Excellent |
| `/dashboard/owner/payment-failed` | `3.46 kB` | `144 kB` | `+41 kB` | Excellent |
| `/dashboard/owner/properties/[id]` | `8.57 kB` | `152 kB` | `+49 kB` | Strong |
| `/dashboard/owner/payments` | `158 B` | `153 kB` | `+50 kB` | Strong |
| `/dashboard/owner/analytics` | `6.27 kB` | `167 kB` | `+64 kB` | Strong (includes charting) |
| `/dashboard/owner/properties/[id]/analytics` | `2.1 kB` | `170 kB` | `+67 kB` | Strong (includes charting) |
| `/dashboard/owner` (Overview) | `6.86 kB` | `172 kB` | `+69 kB` | Strong |
| `/dashboard/owner/properties` | `10 kB` | `181 kB` | `+78 kB` | Strong |
| `/dashboard/owner/enquiries` | `8.78 kB` | `198 kB` | `+95 kB` | Good (Enquiries + Site Visits + IST calendar) |
| `/dashboard/owner/properties/[id]/edit` | `197 B` | `250 kB` | `+147 kB` | Expected (6-step wizard + media uploader) |
| `/dashboard/owner/properties/[id]/preview` | `199 B` | `262 kB` | `+159 kB` | Expected (full `PropertyDetailView` gallery + map) |

## Cross-Platform Comparison (Reference Context)
- Homepage `/`: `250 kB` First Load JS
- Broker Dashboard `/dashboard/broker`: `150 kB` (`leads`: `245 kB`, `analytics`: `202 kB`)
- Super Admin `/admin`: `218 kB`
- **All four Prompt 40 finalized pages (`/notifications`, `/profile`, `/settings`, `/tools`) ship between `127 kB` and `131 kB` First Load JS — zero heavy third-party bloat added!**

## Perceived Performance & Runtime Hygiene
- **Zero Layout Shift Skeletons:** Dedicated `OwnerRouteSkeleton` variants (`overview`, `properties`, `enquiries`, `analytics`, `payments`, `notifications`, `settings`) match final page geometry (`16-loading-skeleton-1440.png`).
- **Zero Unnecessary Network Requests:** Opening `OwnerQuickJump`, expanding locked future sidebar groups, or opening any of the 38 `OwnerComingSoonDialog` modals performs **0 network fetches**.
- **Optimistic Interactions:** Marking individual notifications read updates UI immediately with deterministic rollback on failure.
- **Honest Disclosure on Field CWV:** Exact production bundle metrics and local Chromium rendering checks (`0` console/page errors, `0px` CLS-causing horizontal overflow) are measured above; real-user production Field Core Web Vitals (CrUX LCP/INP/CLS) require live Vercel deployment traffic and are not fabricated here.

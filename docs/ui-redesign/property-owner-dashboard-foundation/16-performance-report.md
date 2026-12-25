# 16 — Property Owner Dashboard Performance Report

All measurements come from the actual `Next.js 15.5.29` production build (`npm run build`), live `next start` probe, and headless Chromium Playwright QA (`qa-phase36.mjs`). Lab measurements are clearly distinguished from production field telemetry (field RUM requires live post-deployment traffic).

## 1. Production Route Bundle Sizes (`103 kB` Shared Base JS)

| Owner Route | Route JS | First Load JS | Notes |
| --- | :---: | :---: | --- |
| `/dashboard/owner` | `6.43 kB` | `161 kB` | Zero broker CRM, Kanban, or third-party charting libraries loaded |
| `/dashboard/owner/properties` | `201 B` | `167 kB` | Lightweight inventory view + route skeleton |
| `/dashboard/owner/properties/[id]` | `10.8 kB` | `131 kB` | Property cockpit + moderation timeline |
| `/dashboard/owner/properties/[id]/analytics` | `140 B` | `124 kB` | Pure zero-dependency SVG chart |
| `/dashboard/owner/enquiries` | `7.4 kB` | `175 kB` | Scoped buyer/tenant enquiry inbox |
| `/dashboard/owner/payments` | `159 B` | `152 kB` | Self-Owner `₹99`/`₹149` payment history |
| `/dashboard/owner/listing-checkout` | `3.44 kB` | `139 kB` | Razorpay checkout view |
| `/dashboard/owner/notifications` | `6.14 kB` | `121 kB` | Owner notifications |
| `/dashboard/owner/profile` | `9.02 kB` | `128 kB` | Owner profile editor |
| `/dashboard/owner/settings` | `7.82 kB` | `127 kB` | Owner preferences & security |

## 2. Architecture & Rendering Optimizations Verified
- **Server-Only Entitlement Isolation:** Separating `OwnerListingPlanBanner` (`owner-listing-plan-banner.tsx`) from server `OwnerEntitlementPanel` (`owner-entitlement-panel.tsx`) kept MongoDB/Mongoose strictly off every client bundle (`0 B` database client leakage).
- **Parallel Server Fetching:** `getOwnerDashboardOverview()` executes all 8 Prisma/service reads concurrently via `Promise.all` (zero request waterfalls).
- **Zero-Bloat Charting:** `OwnerAnalyticsChart` uses pure responsive SVG (`0 kB` Recharts/Chart.js overhead).
- **Image Sizing & Aspect Reservation:** Every `OwnerPropertyCard` reserves fixed `aspect-[16/10]` containers (`sizes` attribute tuned by grid vs. spotlight variant) preventing layout shift (`CLS ≈ 0`).
- **Instant Route Feedback:** `10 / 10` owner routes now ship `loading.tsx` skeletons while `OwnerDashboardShell` keeps the sidebar and header stably mounted across navigation.
- **Playwright Lab Checks (`21 / 21` Captures):** `0` broken images, `0` console errors, `0` page errors, `0` document/main horizontal overflows across `1920px` down to `320px`.

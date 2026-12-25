# 17 — Authentication Performance Report

**Measurement Source:** Production build (`next build`, Next.js `15.5.29`) served via `next start` and measured with Headless Chromium Navigation Timing API (`screenshots/qa-report.json`).

## 1. Bundle Footprint & Lazy-Loading Optimization

- **Shared First Load JS:** `103 kB`
- **Auth Routes First Load JS:**
  - `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`: `2.86 kB` route JS / `175 kB` First Load JS
  - `/account/access-review`, `/account/restricted`: `186 B` route JS / `112 kB` First Load JS
- **Pass 2 Bundle Savings (Lazy `AuthDialog`):** Switching `AuthDialog` to `next/dynamic(..., { ssr: false })` inside `CuratedPropertiesExplorer` and `PropertyMediaShowcase` saved **`48 kB` on Homepage (`/`: `295 kB` -> `247 kB`)** and **`49 kB` on Property Details (`/property/[slug]`: `310 kB` -> `261 kB`)** so public visitors never download Firebase/Auth modal chunks unless they click a contextual sign-in trigger!

## 2. Live Desktop Load Measurements (Local Production Server)

| Route | HTTP Status | TTFB | `domInteractive` | Full Load | Broken Images |
| --- | --- | --- | --- | --- | --- |
| `/login` | 200 | `69 ms` | `118 ms` | `146 ms` | `0` |
| `/login?redirectTo=%2Fproperty%2Flodha-world-towers-worli-mumbai` | 200 | `54 ms` | `91 ms` | `93 ms` | `0` |
| `/login?redirectTo=%2Fpost-property` | 200 | `61 ms` | `97 ms` | `99 ms` | `0` |
| `/login?reason=session_expired&redirectTo=%2Fdashboard%2Fowner` | 200 | `57 ms` | `80 ms` | `85 ms` | `0` |
| `/register` | 200 | `147 ms` | `189 ms` | `195 ms` | `0` |
| `/register?intent=lister&accountType=BROKER` | 200 | `129 ms` | `233 ms` | `235 ms` | `0` |
| `/register?intent=lister&accountType=OWNER` | 200 | `105 ms` | `153 ms` | `155 ms` | `0` |
| `/broker/login` | 200 | `93 ms` | `176 ms` | `211 ms` | `0` |
| `/forgot-password` | 200 | `123 ms` | `217 ms` | `220 ms` | `0` |
| `/verify-email` | 200 | `122 ms` | `179 ms` | `193 ms` | `0` |
| `/account/access-review` | 200 | `440 ms` | `954 ms` | `956 ms` | `0` |
| `/account/restricted` | 200 | `109 ms` | `187 ms` | `190 ms` | `0` |

*Note:* Laboratory local measurements confirm all auth routes load well under the `2.5s` LCP target (`85 ms–235 ms` full load on core Login/Signup/Broker routes) with `0` layout shifts and `priority` loading on the desktop architectural brand photo. Real-world provider latency (Firebase popup, Brevo/Twilio SMS delivery) remains external to frontend bundle performance.

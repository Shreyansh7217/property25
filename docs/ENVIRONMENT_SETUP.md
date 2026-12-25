# Property25 — Environment Setup & Configuration Guide

> **Last Verified:** 17 December 2026
> **Runtime:** Node.js `22.x` (`package.json` engines; verified locally on Node `v20.20.2`) · Next.js `15.5.29` · MongoDB Atlas + Mongoose `9.12.3`
> **Hosting Target:** Vercel (`vercel.json` — `framework: "nextjs"`, region `bom1` Mumbai, `maxDuration: 60` on API routes)
> **Security Rule:** This document contains **zero live secrets, keys, passwords, or real database credentials**.

---

## 1. Environment Variables Matrix

### A. Core Application & Launch Mode

| Variable | Scope | Required (Prod) | Safe Default / Format | Notes |
|---|---|---|---|---|
| `NODE_ENV` | Server | Yes | `production` | Managed automatically by Vercel |
| `APP_ENV` | Server | Yes | `production` | `development` \| `staging` \| `production` |
| `NEXT_PUBLIC_APP_NAME` | Public | Yes | `property25` | Display brand name |
| `NEXT_PUBLIC_APP_URL` | Public | Yes | `https://property25.in` | Exact HTTPS canonical origin (critical for CSRF & SEO) |
| `NEXT_PUBLIC_APP_ENV` | Public | Yes | `production` | Setting `staging` enables `noindex` automatically |
| `PUBLIC_LAUNCH_MODE` | Server | Yes | `false` or `true` | `false` = full marketplace + dashboards unlocked; `true` = two-surface public + Super Admin mode. Confirm intended launch mode with owner before setting! |
| `NEXT_PUBLIC_PUBLIC_LAUNCH_MODE` | Public | Yes | Must match `PUBLIC_LAUNCH_MODE` | Client-side mirror of launch mode |
| `PUBLIC_WAITLIST_MODE` | Server | Optional | `false` | Optional waitlist toggle |
| `SEO_FORCE_NOINDEX` | Server | Prod: `false` | `false` (`true` on staging) | Prevents search indexing on staging |

### B. ₹25 Early-Access Promotional Campaign

| Variable | Scope | Required | Safe Default / Format |
|---|---|---|---|
| `EARLY_ACCESS_POPUP_ENABLED` | Server | Optional | `true` |
| `EARLY_ACCESS_CAMPAIGN_ID` | Server | Optional | `property25-early-access` |
| `EARLY_ACCESS_CAMPAIGN_HEADLINE` | Server | Optional | Campaign headline copy |
| `EARLY_ACCESS_OFFER_PRICE` | Server | Optional | `25` |
| `EARLY_ACCESS_CTA_TEXT` | Server | Optional | `Unlock ₹25 Offer` |
| `EARLY_ACCESS_CAMPAIGN_START_AT` | Server | Optional | ISO-8601 timestamp or empty |
| `EARLY_ACCESS_CAMPAIGN_END_AT` | Server | Optional | ISO-8601 timestamp or empty |

### C. Database (MongoDB Atlas)

| Variable | Scope | Required (Prod) | Notes |
|---|---|---|---|
| `MONGODB_URI` | Server Secret | Yes | Dedicated `mongodb+srv://...` Atlas cluster URI (recommend `ap-south-1` Mumbai to match Vercel `bom1`) |
| `MONGODB_DB_NAME` | Server | Yes | Active database name (e.g., `landspacefinder`) |

### D. Authentication, Security & Reverse Proxy

| Variable | Scope | Required (Prod) | Notes |
|---|---|---|---|
| `AUTH_SECRET` | Server Secret | Yes | `>= 32` random bytes (`openssl rand -base64 48`); NEVER reuse dev secret |
| `SESSION_COOKIE_NAME` | Server | Optional | Defaults to `bhumisetu_session` |
| `AUTH_TRUST_PROXY_HEADERS` | Server | Yes (`true`) | Required behind Vercel/Cloudflare for IP rate limits & CSRF origin checks |
| `CSP_ENFORCE` | Server | Recommended | `false` (`Report-Only`) initially -> flip to `true` after clean CSP report verification |
| `ADMIN_MFA_OPT_IN_ENABLED` | Server | Optional | `false` default; set `true` to enable optional Super Admin TOTP MFA enrollment |
| `ALLOW_DEV_SEED` | Server | **MUST BE `false`** | Blocks `npm run db:seed` in production |
| `ALLOW_SUPER_ADMIN_BOOTSTRAP` | Server | **MUST BE `false`** | Enable temporarily ONLY for one-time `npm run auth:bootstrap-admin`, then immediately reset to `false` |
| `AUTH_DEV_MAIL_CAPTURE` | Server | **MUST BE `false`** | Disables local filesystem `/dev-mail` capture |
| `NEXT_PUBLIC_ENABLE_DEMO_PREVIEW` | Public | **MUST BE `false`** | Disables demo fixture toggles |

### E. Cloud Media Storage (Required in Serverless Production)

| Variable | Scope | Required (Prod) | Notes |
|---|---|---|---|
| `MEDIA_PROVIDER` | Server | Yes | `CLOUDINARY` (or `S3`) |
| `MEDIA_ENVIRONMENT` | Server | Yes | `production` |
| `ALLOW_LOCAL_MEDIA_STORAGE` | Server | **MUST BE `false`** | Serverless filesystems are ephemeral |
| `CLOUDINARY_CLOUD_NAME` | Server Secret | Yes (if Cloudinary) | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Server Secret | Yes (if Cloudinary) | Server-only API key |
| `CLOUDINARY_API_SECRET` | Server Secret | Yes (if Cloudinary) | Server-only API secret |

### F. Email, SMS OTP, Firebase Auth & Scheduled Crons

| Variable | Scope | Required (Prod) | Notes |
|---|---|---|---|
| `EMAIL_PROVIDER` | Server | Yes (for live emails) | `resend` |
| `EMAIL_FROM` | Server | Yes (for live emails) | Verified domain sender (`Property25 <no-reply@your-domain>`) |
| `RESEND_API_KEY` | Server Secret | Yes (for live emails) | Resend API token |
| `CRON_SECRET` | Server Secret | Yes | `>= 16` random chars (`openssl rand -hex 32`) protecting `/api/notifications/process` & `/api/crm/jobs/reminders` |
| `CRM_CRON_SECRET` | Server Secret | Optional | Optional dedicated secret for reminder job |
| `SMS_PROVIDER` | Server | Optional | `BREVO` (or Twilio/MSG91) |
| `BREVO_API_KEY` | Server Secret | Optional | Server-only Brevo SMS key |
| `BREVO_SMS_SENDER` | Server | Optional | Approved Brevo SMS sender ID (not an email) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public | Optional (Google Sign-In) | Firebase web app key; add deployed domain to Firebase Authorized Domains |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Public | Optional | Firebase auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Public | Optional | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Public | Optional | Firebase app ID |

### G. Maps & Payments (Razorpay)

| Variable | Scope | Required | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_MAP_PROVIDER` | Public | Recommended | `maptiler` \| `mapbox` \| `custom` (defaults to OSM dev tiles if unset) |
| `NEXT_PUBLIC_MAP_API_KEY` | Public | Optional | Commercial tile API key |
| `RAZORPAY_MODE` | Server | Optional | `test` default; **do not switch to `live` without explicit owner authorization** |
| `RAZORPAY_LIVE_MODE_APPROVED` | Server | Safety Guard | Keep `false` until live payment sign-off |
| `RAZORPAY_KEY_ID` | Server Secret | When Payments Active | `rzp_test_...` (staging) or `rzp_live_...` (approved prod) |
| `RAZORPAY_KEY_SECRET` | Server Secret | When Payments Active | Server-only Razorpay secret |
| `RAZORPAY_WEBHOOK_SECRET` | Server Secret | When Payments Active | HMAC webhook verification secret |
| `PROPERTY25_LISTING_PAYMENTS_PAUSED` | Server | Emergency Brake | Set `true` to pause NEW checkout orders while keeping verification/webhooks running |

---

## 2. Vercel Configuration (`vercel.json`)

- **Region:** `bom1` (Mumbai, India)
- **Install / Build:** `npm ci` / `npm run build`
- **API Timeout:** `maxDuration: 60` seconds for `src/app/api/**/route.ts`
- **Scheduled Crons:**
  - `0 3 * * *` (03:00 UTC / 08:30 IST daily): `GET /api/notifications/process`
  - `0 4 * * *` (04:00 UTC / 09:30 IST daily): `GET /api/crm/jobs/reminders`

---

## 3. Local Development & Preflight Commands

```bash
# 1. Install dependencies cleanly
npm ci

# 2. Copy template and populate local credentials (never commit .env)
cp .env.example .env

# 3. Validate environment readiness
npm run env:validate                    # Local checks
npm run preflight:prod                  # Production preflight gate (run with prod env)
node scripts/verify-deployment-env.mjs --target=production --check-db

# 4. Quality gates
npm run typecheck
npm run lint
npm test
npm run build

# 5. Start production build locally
npm run start
```

### Current Preflight Baseline Observed Locally (`2026-12-17`)
- `node scripts/verify-deployment-env.mjs --target=local`: `11 passed, 4 warnings, 0 blocked, 1 failed` (`PUBLIC_LAUNCH_MODE="false"` — intentionally unlocked per product decision; note that `scripts/verify-deployment-env.mjs` still checks for the legacy two-surface `PUBLIC_LAUNCH_MODE="true"` flag unless updated or aligned to the owner's launch strategy).
- `node scripts/verify-deployment-env.mjs --target=production`: `7 passed, 2 warnings, 2 blocked` (`EMAIL_PROVIDER`, `CRON_SECRET`), `6 failed` (local dev `AUTH_SECRET`, HTTP `NEXT_PUBLIC_APP_URL`, `AUTH_TRUST_PROXY_HEADERS=false`, `AUTH_DEV_MAIL_CAPTURE=true`, `ALLOW_LOCAL_MEDIA_STORAGE=true`, `PUBLIC_LAUNCH_MODE=false`) — confirms production environment variables must be populated cleanly in Vercel before live cutover.

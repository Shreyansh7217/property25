# BhumiSetu — Deployment Readiness & Hosting Configuration Guide

## 1. Recommended Target Topology (Aligned with Actual Repository Architecture)

| Layer | Recommended Managed Service | Repository Integration |
|---|---|---|
| **Web Application (SSR + API Routes)** | **Vercel** (Node.js 20+ runtime) | `npm run build` (`prisma generate && next build`), `npm run start` (`next start`), `next.config.ts` with security headers & `optimizePackageImports`. |
| **Primary Database** | **Managed PostgreSQL 16** (Neon / Supabase / RDS / Railway) | Prisma 6 ORM (`DATABASE_URL` pooled + `DIRECT_URL` direct for `npx prisma migrate deploy`). 15 verified migrations. |
| **Media & CDN Storage** | **Cloudinary** | Configured via `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (`ALLOW_LOCAL_MEDIA_STORAGE="false"`). Remote pattern `res.cloudinary.com` enabled in `next.config.ts`. |
| **Transactional Email** | **Resend** | Configured via `EMAIL_PROVIDER="resend"`, `RESEND_API_KEY`, `EMAIL_FROM`. Fails gracefully when unconfigured without hanging requests. |
| **Background Reminders & Outbox Cron** | **Vercel Cron / GitHub Actions / Managed Scheduler** | Periodic `POST https://<domain>/api/crm/jobs/reminders` with header `x-crm-cron-secret: $CRM_CRON_SECRET` every 5 minutes. Idempotent DB row-claiming prevents duplicate sends. |

---

## 2. Build, Migration & Start Commands

```bash
# 1. Verify database migrations (against DIRECT_URL after backup)
npx prisma migrate deploy

# 2. Build optimized Next.js production bundle
npm run build

# 3. Start production server (Node host) or deploy via Vercel
npm run start

# 4. Verify live readiness probe
curl -sf https://<your-domain>/api/health
```

---

## 3. External Service Integration Classification (Honest Current Local Status)

| Service | Current Local Status | Staging / Production Action Required |
|---|---|---|
| **PostgreSQL (`bhumisetu_dev`)** | **Operational** (15 migrations applied, `43ms` ping) | Provision managed staging & production PostgreSQL instances with PITR backups. |
| **Cloudinary Media CDN** | **Configuration Required** (local disk fallback active locally via `ALLOW_LOCAL_MEDIA_STORAGE`) | Supply `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; set `ALLOW_LOCAL_MEDIA_STORAGE="false"`. |
| **Email (Resend)** | **Configuration Required** (dev capture only in dev; disabled in prod) | Configure verified domain in Resend + set `EMAIL_PROVIDER="resend"`, `RESEND_API_KEY`, `EMAIL_FROM`. |
| **Scheduled Cron Worker** | **Operational Endpoint** (`POST /api/crm/jobs/reminders` secured by `CRM_CRON_SECRET`) | Configure managed 5-minute cron trigger with `x-crm-cron-secret`. |
| **WhatsApp Cloud API & SMS (Twilio/MSG91)** | **Optional / Configuration Required** (webhook signature verified; fails gracefully without hanging when unconfigured) | Supply credentials only when approved business accounts are ready; never send to demo accounts. |
| **Interactive Map Tiles / Geocoding** | **Not Implemented (Phase 14 Bounds API Ready)** | Public UI honestly labels Map Prep without fake pins. |

---

## 4. Pre-Deployment Security & Staging Checklist

- [x] `AUTH_SECRET` >= 32 bytes required and validated by `/api/health`.
- [x] `AUTH_TRUST_PROXY_HEADERS="true"` documented for Vercel/NGINX proxy deployments; `assertSameOrigin` verified for proxied origins.
- [x] `ALLOW_DEV_SEED="false"`, `ALLOW_SUPER_ADMIN_BOOTSTRAP="false"`, `AUTH_DEV_MAIL_CAPTURE="false"`, `NEXT_PUBLIC_ENABLE_DEMO_PREVIEW="false"`.
- [x] Staging environment MUST set `NEXT_PUBLIC_APP_ENV="staging"` and `SEO_FORCE_NOINDEX="true"` to prevent search engine indexing of staging URLs.
- [x] Production database MUST NOT run `npm run demo:seed` or seed fictional accounts/properties.
- [x] HTTP Security Headers active (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Powered-By` stripped).
- [x] `/dev-mail` confirmed HTTP `404` in production builds.
- [ ] External credentials (Managed PG, Cloudinary, Resend, Cron scheduler) provisioned in hosting dashboard before promoting from Staging to Public Production.

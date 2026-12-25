# Property25 — Authorized Production Release Checklist

> **Governance Rule:** Do **NOT** execute production deployment, DNS cutover, database writes, or Razorpay live-mode activation without explicit written approval from the Platform Owner.

---

## Step 1 — Pre-Release Code & Quality Gate Verification
- [ ] Confirm clean working tree on release branch (`git status` reviewed and approved by owner).
- [ ] Run `npm run typecheck` -> `0` errors.
- [ ] Run `npm run lint` (`--max-warnings=0`) -> `0` errors, `0` warnings.
- [ ] Run `npm test` -> `143` passed, `1` opt-in skipped (`mongodb-migration.test.ts`), `0` failed.
- [ ] Run `npm run build` -> Exit `0` with clean `.next` bundle.
- [ ] Confirm `0` stray `console.log` statements and `0` secrets committed in git history.

## Step 2 — Production Environment & Secrets Configuration (Vercel)
- [ ] Configure dedicated production MongoDB Atlas `MONGODB_URI` & `MONGODB_DB_NAME` (recommend `ap-south-1` Mumbai to match Vercel `bom1`).
- [ ] Generate and set a unique `AUTH_SECRET` (`openssl rand -base64 48`).
- [ ] Set `NEXT_PUBLIC_APP_URL` to exact HTTPS production domain (e.g., `https://property25.in`) and `NEXT_PUBLIC_APP_ENV="production"`.
- [ ] Set `AUTH_TRUST_PROXY_HEADERS="true"`.
- [ ] Confirm safety guards are explicitly disabled: `ALLOW_DEV_SEED="false"`, `ALLOW_SUPER_ADMIN_BOOTSTRAP="false"`, `AUTH_DEV_MAIL_CAPTURE="false"`, `ALLOW_LOCAL_MEDIA_STORAGE="false"`, `NEXT_PUBLIC_ENABLE_DEMO_PREVIEW="false"`.
- [ ] Confirm intended `PUBLIC_LAUNCH_MODE` & `NEXT_PUBLIC_PUBLIC_LAUNCH_MODE` (`false` for full marketplace + dashboards vs `true` for two-surface Public + Super Admin mode).
- [ ] Configure durable cloud media (`MEDIA_PROVIDER="CLOUDINARY"`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
- [ ] Configure transactional email (`EMAIL_PROVIDER="resend"`, `RESEND_API_KEY`, verified `EMAIL_FROM`).
- [ ] Generate and set `CRON_SECRET` (`openssl rand -hex 32`) for Vercel scheduled crons (`/api/notifications/process`, `/api/crm/jobs/reminders`).
- [ ] Add production domain to Firebase Authentication → Authorized Domains (if Google Sign-In enabled).
- [ ] Configure commercial map tiles (`NEXT_PUBLIC_MAP_PROVIDER`, `NEXT_PUBLIC_MAP_API_KEY`) or acknowledge temporary OSM fallback.
- [ ] Keep `RAZORPAY_MODE="test"` and `RAZORPAY_LIVE_MODE_APPROVED="false"` until owner signs off on live monetization.

## Step 3 — Database Backup, Indexes & Preflight Validation
- [ ] Confirm MongoDB Atlas automated Continuous Backup / Scheduled Snapshots are enabled on the production cluster and record snapshot ID before release.
- [ ] Run read-only preflight check against production environment:
  ```bash
  node scripts/verify-deployment-env.mjs --target=production --check-db
  ```
- [ ] Confirm compound indexes defined in `src/models/registry.ts` (`Property`, `Enquiry`, `Lead`, `AuditLog`) exist cleanly on Atlas without blocking active traffic.
- [ ] Confirm production Atlas contains clean real/approved inventory (no leftover demo test fixtures) and at least one verified `SUPER_ADMIN` account.

## Step 4 — Domain, SSL/HTTPS & Legal Business Verification
- [ ] Verify DNS `A` / `CNAME` records and active Vercel TLS/HTTPS certificate on production domain.
- [ ] Confirm `HSTS` header (`Strict-Transport-Security: max-age=31536000; includeSubDomains`) activates automatically under `VERCEL_ENV="production"`.
- [ ] Confirm owner legal sign-off on `/privacy-policy`, `/terms-of-use`, `/cookie-policy`, `/disclaimer`, `/listing-policy`, `/grievance-redressal`, `/contact`, RERA disclosures, and ₹25 Early-Access Offer copy.

## Step 5 — Authorized Deployment & Post-Deploy Smoke Checks
- [ ] Trigger authorized Vercel production deployment (Region `bom1`, Node `22.x`).
- [ ] Verify `GET https://<domain>/api/health` returns `200 OK` with healthy DB connectivity.
- [ ] Verify `GET https://<domain>/robots.txt` and `GET https://<domain>/sitemap.xml` reference canonical HTTPS origin and exclude `/admin`, `/dashboard`, `/account/`.
- [ ] Smoke test in desktop Chrome, Safari, and mobile browser:
  - Homepage (`/`) loads cleanly, search autocomplete responds, zero console errors.
  - Property Search (`/properties`) filters and opens a Property Detail (`/property/[slug]`) smoothly.
  - Enquiry modal opens and validates cleanly.
  - ₹25 Early-Access popup displays once and stays dismissed across reload.
  - Unauthenticated requests to `/api/admin/properties`, `/api/owner/overview`, `/api/broker/leads` return `401`.
  - Authenticated Super Admin login succeeds and `/admin` loads Executive Dashboard + Audit Logs.
  - Internal showroom/dev routes return `404`.
- [ ] Verify Vercel Cron invocations succeed without `401`/`500` errors on first scheduled run.

## Step 6 — Post-Launch Hardening & Monitoring (First 72 Hours)
- [ ] Monitor Vercel Logs & `/api/security/csp-report` for 24–72 hours; once verified clean across Razorpay, Firebase, Cloudinary, and Maps, flip `CSP_ENFORCE="true"` and redeploy.
- [ ] Monitor MongoDB Atlas slow-query profiler (`>100 ms`), connection count, and error rates.
- [ ] Track real-user Core Web Vitals (`LCP`, `CLS`, `INP`, `TTFB`) in Vercel Speed Insights / Analytics.
- [ ] Schedule non-breaking `mongodb` dependency patch (`npm audit fix`) and plan future `next@16` / `zod@4` upgrade milestones.

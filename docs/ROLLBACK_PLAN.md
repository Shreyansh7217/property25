# Property25 — Rollback, Recovery & Incident Response Plan

> **Architecture Baseline:** Next.js `15.5.29` on Vercel (`bom1` Mumbai) · MongoDB Atlas (Mongoose `9.12.3`) · Cloudinary CDN
> **Note:** Supersedes legacy PostgreSQL/Prisma procedures in [`docs/ROLLBACK_AND_BACKUP.md`](./ROLLBACK_AND_BACKUP.md) from prior to the MongoDB Atlas migration.
> **Honest Disclosure:** Live MongoDB Atlas backup/restore drills were **not executed** in this workspace (`Not tested`). The Platform Owner must confirm Atlas Cloud Backup schedules and run a staging restore drill before high-volume commercial launch.

---

## 1. Rollback Decision & Authorization Ownership

- **Emergency Stop / Rollback Authority:** Platform Owner or Designated Release Engineer.
- **Immediate Rollback Triggers:**
  - `GET /api/health` fails (`503` / persistent DB disconnect) for `> 2 minutes` after deploy.
  - Authentication/CSRF loop blocking login (`403 CSRF_REJECTED` or `500` on `/api/auth/*`).
  - Broken public homepage, search, or property detail SSR (`5xx` error spike).
  - Unintended data leakage, broken RBAC isolation, or unexpected payment/webhook failure.
  - Severe visual regression or broken checkout/lead submission on mobile or desktop.

---

## 2. Instant Application Rollback (Vercel)

1. Open **Vercel Dashboard → Project → Deployments**.
2. Locate the previous verified immutable production deployment.
3. Click **⋮ → Instant Rollback** (re-points production traffic to the prior build artifact within seconds without rebuilding).
4. Verify immediately:
   - `GET https://<domain>/api/health` returns `200 OK`.
   - Public homepage (`/`), `/properties`, `/property/[slug]`, and `/admin` render normally.
   - Next.js ISR/tag caches (`cms:*`, `seo:config`, `properties:public`) auto-revalidate within `60s` or immediately via Super Admin publish.

---

## 3. Payment & Feature-Flag Emergency Brakes (Zero-Deploy Mitigations)

Before a full deployment rollback, targeted operational controls can isolate risk immediately:
1. **Pause New Listing Payments (Keep Verification & Webhooks Alive):**
   - Set `PROPERTY25_LISTING_PAYMENTS_PAUSED="true"` in Vercel Production Environment and redeploy/reload, OR disable live monetization via `/admin/settings/listing-pricing`.
   - Never drop or delete payment/order/webhook collections during rollback; preserve full financial reconciliation trails.
2. **Disable Live Razorpay Guard:**
   - Ensure `RAZORPAY_LIVE_MODE_APPROVED="false"` and `RAZORPAY_MODE="test"` if payment gateway behavior is abnormal.
3. **Lock Individual Platform Features:**
   - Super Admin can toggle non-core modules via `/admin/features` (audit-logged) without deploying code.
4. **Revert CSP Enforcement:**
   - If enabling `CSP_ENFORCE="true"` blocks a third-party script (e.g., Razorpay/Firebase/Maps), immediately reset `CSP_ENFORCE="false"` to return to `Report-Only` mode.

---

## 4. Environment Variable & Secret Rollback

- Keep versioned encrypted backups of all environment variables outside Git (e.g., Vercel Environment History + team password manager).
- **Secret Rotation Impact:**
  - Rotating `AUTH_SECRET` cleanly invalidates existing `AuthenticationSession` token hashes (users re-authenticate; zero data loss).
  - Rotating `RESEND_API_KEY`, `CRON_SECRET`, `CLOUDINARY_API_SECRET`, or `BREVO_API_KEY` requires updating Vercel env vars + redeploy with zero DB downtime.

---

## 5. MongoDB Atlas Schema Compatibility & Data Recovery

### Schema Compatibility Discipline
- Mongoose schemas (`src/models/registry.ts`) follow **expand-first, backward-compatible** document shapes so rolling back application code to the previous release remains compatible with live MongoDB documents.
- **Never** run destructive `dropCollection` or unverified bulk-delete scripts during an incident.

### Backup & Point-in-Time Recovery (Owner Operational Verification Required)
1. Enable **MongoDB Atlas Cloud Backups** with **Continuous Cloud Backup (PITR)** on the production cluster (minimum `7`-day staging / `30`-day production retention recommended).
2. Always capture an on-demand Atlas snapshot **before** running any one-off data migration script (`db:migrate:*`, `locations:import`, `db:repair:taxonomy`).
3. If data corruption occurs:
   - First roll back or pause write surfaces via Vercel Instant Rollback / Maintenance mode.
   - Restore the pre-change Atlas snapshot into a **separate staging/recovery cluster** first (never blindly overwrite production before inspecting).
   - Validate document counts across critical collections (`users`, `properties`, `enquiries`, `leads`, `listing_payments`, `audit_logs`, `cms_pages`, `cms_assets`).
   - Switch `MONGODB_URI` to the validated restored cluster (or promote via Atlas) and re-run smoke checks.

---

## 6. Incident Triage Quick Reference

| Symptom | First Diagnostic | Immediate Mitigation |
|---|---|---|
| `GET /api/health` returns `503` | Inspect Atlas network access list & cluster health | Verify Vercel IP/Atlas whitelist & `MONGODB_URI`; rollback if caused by release |
| Login fails with `403 CSRF_REJECTED` | Compare `NEXT_PUBLIC_APP_URL` against live HTTPS origin & `AUTH_TRUST_PROXY_HEADERS` | Set exact HTTPS `NEXT_PUBLIC_APP_URL` & `AUTH_TRUST_PROXY_HEADERS="true"` |
| Media uploads fail in production | Inspect `MEDIA_PROVIDER` & `CLOUDINARY_*` credentials | Verify Cloudinary keys & ensure `ALLOW_LOCAL_MEDIA_STORAGE="false"` |
| Outbox emails / reminders not firing | Check Vercel Cron logs & `CRON_SECRET` / `RESEND_API_KEY` | Re-verify `CRON_SECRET` & verified `EMAIL_FROM` domain; outbox jobs retry idempotently |
| Razorpay webhook returns `400` | Check `RAZORPAY_WEBHOOK_SECRET` mismatch | Align secret in Razorpay Dashboard & Vercel; do not disable HMAC verification |

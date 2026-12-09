# BhumiSetu — Database Backup, Recovery & Deployment Rollback Playbook

## 1. PostgreSQL Backup Strategy

### Managed PostgreSQL (Neon / Supabase / RDS / Railway)
1. **Automated Continuous Backups (PITR)**: Enable Point-in-Time Recovery (minimum 7 days staging, 30 days production) with daily logical snapshots.
2. **Pre-Migration Mandatory Dump**: Before running ANY schema migration (`npx prisma migrate deploy`), take a verified compressed logical snapshot:
   ```bash
   pg_dump "$DIRECT_URL" --format=custom --no-owner --no-acl -f "bhumisetu_pre_mig_$(date -u +%Y%m%dT%H%M%SZ).dump"
   pg_restore --list "bhumisetu_pre_mig_*.dump" | head -n 20
   ```
3. **Retention & Verification**: Store encrypted backups off-region (S3/GCS with SSE-KMS) and test restore into a scratch staging DB monthly.

---

## 2. Migration Rollback & Recovery Procedure

Prisma migrations are forward-only SQL scripts under `prisma/migrations/` (15 applied migrations verified via `npx prisma migrate status`).

### Safe Migration Rollout
1. Run `npx prisma migrate status` against `DIRECT_URL` to confirm drift-free baseline.
2. Create verified pre-migration `pg_dump` backup.
3. Deploy expand-first schema changes (`npx prisma migrate deploy`).
4. Verify `GET /api/health` returns HTTP `200` and smoke-test core routes.

### Recovery If a Migration Fails Mid-Deploy
1. Inspect failed migration state:
   ```bash
   npx prisma migrate status
   ```
2. If DDL failed atomically without mutating live tables, roll back the recorded state:
   ```bash
   npx prisma migrate resolve --rolled-back "<migration_folder_name>"
   ```
3. If data was modified or corrupted, **DO NOT improvise manual DROP statements**:
   - Put application in maintenance / revert Vercel deployment to previous known-good release.
   - Restore the pre-migration snapshot into a fresh database or PITR branch, validate row counts (`User`, `Property`, `Enquiry`, `Lead`, `CmsPage`, `CmsAsset`), and swap `DATABASE_URL` / `DIRECT_URL`.

---

## 3. Application Deployment Rollback (Vercel / Node Host)

1. **Instant Rollback on Vercel**:
   - Promote the previous immutable deployment in Vercel Dashboard → Deployments → **Instant Rollback** (restores exact previous `.next` build and serverless functions within seconds).
2. **Self-Hosted / Container Rollback**:
   - Redeploy previous Git SHA / container digest (`docker pull ...:<prev-sha>`), restart Node server (`npm run start`), and verify `GET /api/health`.
3. **Cache Consistency After Rollback**:
   - Public cache tags (`cms:navigation`, `cms:settings`, `cms:pages`, `seo:config`, `properties:public`) auto-revalidate within 60 seconds or immediately upon admin publish.

---

## 4. Environment Configuration Recovery

1. Maintain versioned, access-controlled environment profiles in your secrets manager (Vercel Encrypted Env Vars / 1Password / AWS Secrets Manager) aligned with [docs/ENV_CONFIGURATION.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ENV_CONFIGURATION.md) and [.env.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.example).
2. **Secret Rotation**:
   - Rotating `AUTH_SECRET` invalidates active `AuthenticationSession` token hashes cleanly (users simply re-authenticate; no data loss).
   - Rotating `CRM_CRON_SECRET`, `RESEND_API_KEY`, or `CLOUDINARY_API_SECRET` requires zero database downtime — update env var and redeploy.

---

## 5. Media Storage Backup & Recovery

- **Cloudinary (Production)**: Enable Cloudinary auto-backup to preserve original uploaded images/videos/PDFs against accidental deletion; DB metadata (`CmsAsset`, `PropertyMedia`, `MediaReference`) tracks every public URL and `providerPublicId`.
- **Static Brand & Curated Assets**: Version-controlled under `public/images/` (25 verified files).
- **Orphan Reconciliation**: Admins can run non-destructive dry-run reconciliation via `/admin/media` (`POST /api/admin/media/overview` with `dryRun: true`) before pruning unreferenced assets.

---

## 6. Background Worker & Cron Restart Behavior

- **Endpoint**: `POST /api/crm/jobs/reminders` (authenticated via `x-crm-cron-secret: $CRM_CRON_SECRET` or `ADMIN`/`SUPER_ADMIN` session).
- **Idempotency & Concurrency Safety**:
  - `processNotificationOutboxBatch` claims jobs atomically with `updateMany` status lock (`PROCESSING`, `lockedAt`, `lockedByWorker`) and schedules exponential retry (`RETRY_SCHEDULED`) on transient provider errors.
  - `dispatchDueFollowUpReminders` claims due rows atomically via `where: { id, reminderSentAt: null, status: "PENDING" }`, preventing duplicate sends across worker restarts.
- **Restart Recovery**: If a scheduled worker crashes mid-batch, re-running the cron job safely skips already-sent items and retries failed items up to retry bounds without hanging HTTP request paths.

---

## 7. Incident Troubleshooting Quick Reference

| Symptom | First Check | Immediate Mitigation |
|---|---|---|
| `GET /api/health` returns `503` | Check `database.status` & PostgreSQL pool limits | Verify `DATABASE_URL` pool params (`connection_limit=10`), restart DB pooler |
| Login returns `403 CSRF_REJECTED` in prod | Check `NEXT_PUBLIC_APP_URL` & `AUTH_TRUST_PROXY_HEADERS` | Set `NEXT_PUBLIC_APP_URL` to exact HTTPS domain and `AUTH_TRUST_PROXY_HEADERS="true"` |
| Images fail to load | Check Cloudinary credentials & `next.config.ts` `remotePatterns` | Verify `res.cloudinary.com` access & asset `status = AVAILABLE` |
| Emails not arriving | Inspect `/admin/notifications/delivery-logs` & `/admin/settings/notifications` | Verify `EMAIL_PROVIDER="resend"`, valid `RESEND_API_KEY`, verified `EMAIL_FROM` domain |
| Slow route latency | Inspect `/admin/system/performance` & PostgreSQL `pg_stat_activity` | Execute health probe, verify indexes, check long-running queries |

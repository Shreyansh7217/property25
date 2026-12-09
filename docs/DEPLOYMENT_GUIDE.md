# BhumiSetu — Authentication, Feature Flag, Environment, Deployment & Rollback Guides

This document consolidates the operational guides for:
- `AUTHENTICATION_MIGRATION.md`
- `FEATURE_FLAG_MIGRATION.md`
- `ENV_CONFIGURATION.md`
- `DEPLOYMENT_GUIDE.md`
- `DATABASE_ROLLBACK_PLAN.md`

---

## 1. Authentication Migration (`AUTHENTICATION_MIGRATION.md`)

- **Preserved Architecture**: BhumiSetu uses an opaque HTTP-only session cookie (`bhumisetu_session`) with SHA-256 token hashing and `scrypt` password hashing (`src/lib/auth/crypto.ts`, `src/lib/auth/session.ts`, `src/modules/auth/identity-service.ts`).
- **MongoDB Collections**:
  - `users`: Preserves all user IDs, email addresses, phone numbers, `scrypt` password hashes, and roles (`SUPER_ADMIN`, `ADMIN`, `OWNER`, `BROKER`, `BUILDER`, `BUYER`, `TENANT`).
  - `role_assignments`: Preserves role assignment status (`ACTIVE`, `PENDING_REVIEW`, `SUSPENDED`).
  - `authentication_sessions`: Preserves active session hashes, expirations, and device metadata.
  - `auth_rate_limit_buckets`: Replaced PostgreSQL `ON CONFLICT` raw SQL in [src/modules/auth/rate-limit.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/auth/rate-limit.ts) with atomic MongoDB document rate-limit window updates.

---

## 2. Feature Flag Migration (`FEATURE_FLAG_MIGRATION.md`)

- **Mongoose Model**: `PlatformFeatureFlagModel` in [src/models/FeatureFlag.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/FeatureFlag.ts) (`collection: "platform_feature_flags"`).
- **Centralized Registry**: [src/modules/features/registry.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/features/registry.ts) defines all 27 platform modules (12 `ACTIVE` launch modules, 7 `LOCKED` / `READY_TO_ENABLE` modules, 8 `IN_DEVELOPMENT` modules).
- **Environment Isolation**: Stored documents are keyed by `{ featureKey, environment }` so enabling a module in `staging` never enables it in `production`.

---

## 3. Environment Configuration & Vercel Deployment (`ENV_CONFIGURATION.md` & `DEPLOYMENT_GUIDE.md`)

### property25 on Vercel Hobby

Import `Shreyansh7217/property25`, select the **Next.js** framework preset, and leave the root directory at the repository root (not `mobile`). The committed configuration runs `npm ci` and `npm run build`, uses Node.js 22, and lets Next.js select its output directory. Do not select static export or run database migrations during builds.

Set environment variables in **Vercel → Project → Settings → Environment Variables**. Use `.env.production.example` as a variable-name reference; replace placeholders privately in the dashboard. At minimum configure `MONGODB_URI`, `MONGODB_DB_NAME`, a unique `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL` with the actual HTTPS deployment/custom domain, `NEXT_PUBLIC_APP_ENV=production`, both public launch flags, and `AUTH_TRUST_PROXY_HEADERS=true`. Do not upload a local `.env` file. For Preview deployments use a separate Atlas database, `NEXT_PUBLIC_APP_ENV=staging`, and `SEO_FORCE_NOINDEX=true`.

MongoDB must be an external Atlas replica set or sharded cluster because listing payments use transactions. Ensure the Vercel runtime can reach Atlas; a laptop-only IP allowlist will not permit Vercel connections. Run additive listing-payment setup separately from a trusted terminal against the intended database before accepting payments. Existing database names and collections are preserved.

Configure Cloudinary or S3 for durable uploads and leave `ALLOW_LOCAL_MEDIA_STORAGE=false` and `AUTH_DEV_MAIL_CAPTURE=false`. Vercel instances cannot persist development files. The existing multipart upload forms are suitable only for files below the platform request limit (4.5 MB including multipart overhead); larger photos, PDFs, and videos need the signed direct-upload flow rather than posting the bytes through a function. The existing Cloudinary authorization/finalization endpoints are `/api/media/upload-signature` and `/api/media/finalize`. Uploading directly must retain ownership, visibility, size, and content validation. Do not increase UI upload limits to work around a hosting payload limit.

For Google sign-in, add the deployed hostname in **Firebase Authentication → Settings → Authorized domains**, enable the Google provider, and set the four `NEXT_PUBLIC_FIREBASE_*` web-app values shown in the production template. Provider secrets remain server-side. Configure email, payment, and webhook credentials only for providers you intend to use.

The default `vercel.json` is compatible with Hobby's daily cron limit:

| Job | Schedule (UTC) | Approximate India time |
| --- | --- | --- |
| Notifications | `0 3 * * *` | 08:30 IST daily |
| CRM reminders | `0 4 * * *` | 09:30 IST daily |

Hobby does not guarantee minute-precise scheduling. Set a private `CRON_SECRET` in Vercel; Vercel sends it as a Bearer authorization header. Daily jobs batch pending work, so notification delivery and follow-ups can wait until the next run. For frequent reminders, use an authenticated external scheduler calling the existing endpoints, or switch to a paid plan and deliberately restore the original 15-minute/hourly schedules.

The `.vercelignore` excludes local secrets, mobile sources, recordings, and migration backups. `next.config.ts` explicitly bundles static images needed by authenticated media handlers; their access checks still run. Function duration is capped at 60 seconds, and the runtime's existing MongoDB pool is reused within each warm instance.

After importing, deploy and verify the homepage, sign-in (including Google), listing discovery, a protected photo, and an authorized payment-provider test flow. A successful build alone does not verify cloud credentials or provider configuration.

References: [Vercel cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing), [function limits](https://vercel.com/docs/functions/limitations), [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).


Required Vercel environment variables:

```env
NODE_ENV="production"
APP_ENV="production"
NEXT_PUBLIC_APP_ENV="production"
NEXT_PUBLIC_APP_NAME="property25"
NEXT_PUBLIC_APP_URL="https://property25.in"
PUBLIC_LAUNCH_MODE="true"
NEXT_PUBLIC_PUBLIC_LAUNCH_MODE="true"
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster-host>/bhumisetu_production?retryWrites=true&w=majority"
MONGODB_DB_NAME="bhumisetu_production"
AUTH_SECRET="<32+ byte base64 secret>"
SESSION_COOKIE_NAME="bhumisetu_session"
AUTH_TRUST_PROXY_HEADERS="true"
MEDIA_PROVIDER="CLOUDINARY"
MEDIA_ENVIRONMENT="production"
ALLOW_LOCAL_MEDIA_STORAGE="false"
CLOUDINARY_CLOUD_NAME="<cloud-name>"
CLOUDINARY_API_KEY="<api-key>"
CLOUDINARY_API_SECRET="<api-secret>"
ALLOW_DEV_SEED="false"
```

- **Build Command**: `npm run build` (`next build` — no `prisma generate` step required).

---

## 4. Safe Database Cutover & Rollback Plan (`DATABASE_ROLLBACK_PLAN.md`)

1. **Protected Recovery Snapshot**: The pre-cutover PostgreSQL snapshot is preserved in `storage/migration-backups/postgres-backup.json` (`2,632` records across `95` tables), and the original PostgreSQL database remains untouched and read-intact.
2. **Delta Reconciliation Before Any Rollback**:
   - Query `audit_logs`, `properties`, `enquiries`, `leads`, `cms_pages`, and `cms_assets` in MongoDB where `updatedAt > <cutoverTimestamp>` to export any newly created enquiries, listing requests, or CMS updates before switching traffic.

# BhumiSetu — Staging Deployment & Live Production Launch Runbook

**Scope:** Two-Surface Public Launch (`PUBLIC_LAUNCH_MODE="true"`) — **Public Real Estate Website + Super Admin Operational Panel Only**.  
All postponed Buyer, Tenant, Owner, Broker, Agency, and Builder dashboards remain server-side disabled (`404`/`403`) while preserving their code and schema for future phases.

---

## 1. Repository Deployment Artifacts Prepared

| File | Purpose |
|---|---|
| [vercel.json](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/vercel.json) | Vercel framework config (`bom1` Mumbai region, `npm ci`, `npm run build`, 30s API maxDuration, scheduled Cron triggers for `/api/notifications/process` and `/api/crm/jobs/reminders`) |
| [.github/workflows/ci-and-staging.yml](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.github/workflows/ci-and-staging.yml) | Automated GitHub Actions workflow running `env:validate`, `prisma migrate deploy`, `typecheck`, `lint`, `test` (38 suites), and `next build` against PostgreSQL 16 |
| [scripts/verify-deployment-env.mjs](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/verify-deployment-env.mjs) | Pre-flight environment validator (`npm run env:validate -- --target=local\|ci\|staging\|production`) with secret masking |
| [.env.staging.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.staging.example) | Complete Staging environment variable template (`NEXT_PUBLIC_APP_ENV="staging"`, `SEO_FORCE_NOINDEX="true"`, isolated `bhumisetu_staging` DB, Cloudinary `MEDIA_ENVIRONMENT="staging"`) |
| [.env.production.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.production.example) | Complete Production environment variable template (`NEXT_PUBLIC_APP_ENV="production"`, `SEO_FORCE_NOINDEX="false"`, `ALLOW_DEV_SEED="false"`, isolated `bhumisetu_prod` DB, Cloudinary `MEDIA_ENVIRONMENT="production"`) |
| [prisma/schema.prisma](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/prisma/schema.prisma) | Configured with both `url = env("DATABASE_URL")` (pooled serverless connection) and `directUrl = env("DIRECT_URL")` (direct non-pooled migration connection) |

---

## 2. Separate Staging & Production PostgreSQL Architecture

### Strict Database Separation Rules
1. **Never share a database between Staging and Production.** Provision two separate PostgreSQL 16 databases (e.g., on Neon, Supabase, AWS RDS, or Railway in `ap-south-1` Mumbai):
   - **Staging DB:** `bhumisetu_staging`
   - **Production DB:** `bhumisetu_prod`
2. **Connection Pooling (`DATABASE_URL` vs `DIRECT_URL`):**
   - `DATABASE_URL`: Use the PgBouncer/pooled connection string (`?sslmode=require&pgbouncer=true&connection_limit=15`) for Next.js serverless runtime queries.
   - `DIRECT_URL`: Use the direct port-5432 connection string (`?sslmode=require`) used exclusively by `npx prisma migrate deploy`.
3. **Safe Non-Destructive Migrations Only:**
   - Always apply schema migrations using:
     ```bash
     npx prisma migrate deploy
     ```
   - **NEVER** run `prisma migrate reset`, `prisma db push --force-reset`, or `npm run demo:seed` against the Production database.
4. **Bootstrapping Production Foundation & Super Admin (Without Demo Data):**
   - On the fresh Production database (`ALLOW_DEV_SEED="false"`), apply migrations and bootstrap the initial Super Admin account:
     ```bash
     npx prisma migrate deploy
     INITIAL_SUPER_ADMIN_EMAIL="admin@bhumisetu.in" \
     INITIAL_SUPER_ADMIN_NAME="BhumiSetu Super Admin" \
     INITIAL_SUPER_ADMIN_PASSWORD="<STRONG_PRODUCTION_PASSPHRASE>" \
     npm run auth:bootstrap-admin
     ```

---

## 3. Cloudinary Media Provider & Image Delivery Verification

- **Folder Isolation:** `resolveCloudinaryFolder()` in [src/modules/media/providers.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/media/providers.ts) namespaces all uploaded assets by `MEDIA_ENVIRONMENT`:
  - Staging uploads go to `bhumisetu/staging/{properties,floor-plans,brochures,editorial,branding,cms}`
  - Production uploads go to `bhumisetu/production/{properties,floor-plans,brochures,editorial,branding,cms}`
- **Production Safety Guard:** When `NODE_ENV="production"` and `ALLOW_LOCAL_MEDIA_STORAGE="false"`, local filesystem uploads are disabled so ephemeral serverless disk storage is never used in staging/production.
- **Next.js Image Optimization:** [next.config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/next.config.ts) whitelists `https://res.cloudinary.com` and serves `image/avif` and `image/webp`.

---

## 4. Exact Steps to Deploy Protected Staging on GitHub + Vercel

Because this local machine does not currently have a remote GitHub URL or authenticated `vercel` CLI session configured, execute the following commands once your GitHub repository and Vercel project are ready:

### Step 1 — Push Repository to GitHub
```bash
git add -A
git commit -m "chore(release): prepare two-surface public launch and staging deployment"
git branch -M main
git checkout -b staging
git remote add origin https://github.com/<YOUR_ORG>/<YOUR_REPO>.git
git push -u origin main staging
```

### Step 2 — Configure Staging Environment Variables in Vercel
1. Import the GitHub repository into **Vercel** (`Regions: Mumbai (bom1)` is preconfigured in `vercel.json`).
2. In **Vercel Project Settings -> Environment Variables**, copy all keys from [.env.staging.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.staging.example) for the **Preview (`staging` branch)** environment.
3. Validate locally against your staging `.env.staging` file before deploying:
   ```bash
   node scripts/verify-deployment-env.mjs --target=staging --env-file=.env.staging
   ```
4. Enable **Vercel Deployment Protection** (Password Protection or Vercel Authentication) on Preview/Staging deployments, and ensure `NEXT_PUBLIC_APP_ENV="staging"` and `SEO_FORCE_NOINDEX="true"` are set so search engines never index staging (`Disallow: /` in `/robots.txt` and empty `/sitemap.xml`).

### Step 3 — Run Staging Database Migrations & Seed Optional Staging Fixtures
```bash
DATABASE_URL="<STAGING_POOLED_URL>" DIRECT_URL="<STAGING_DIRECT_URL>" npx prisma migrate deploy
```
*(Optional for Staging QA only: seed the clearly-labeled staging demonstration dataset or bootstrap the staging Super Admin via `npm run auth:bootstrap-admin`.)*

---

## 5. Production Cutover, Domain/HTTPS, Backups, Monitoring & Rollback

### Pre-Cutover Checklist
1. Populate **Production** environment variables in Vercel from [.env.production.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.production.example) (`NEXT_PUBLIC_APP_URL="https://www.bhumisetu.in"`, `NEXT_PUBLIC_APP_ENV="production"`, `SEO_FORCE_NOINDEX="false"`, `ALLOW_DEV_SEED="false"`, `ALLOW_LOCAL_MEDIA_STORAGE="false"`, `PUBLIC_LAUNCH_MODE="true"`).
2. Run `npx prisma migrate deploy` and `npm run auth:bootstrap-admin` against the **Production** PostgreSQL database.
3. Enable automated daily snapshots + Point-in-Time Recovery (PITR) on the managed Production PostgreSQL cluster.
4. Connect custom domain (`bhumisetu.in` and `www.bhumisetu.in`) in Vercel Domains with automatic Let's Encrypt HTTPS TLS certificates.
5. Configure an external uptime monitor (e.g., BetterStack / UptimeRobot / Checkly) polling `GET https://www.bhumisetu.in/api/health` every 60 seconds (alerts on HTTP `!= 200` or `database.status != "connected"`).

### Instant Rollback Procedure
- **Application Rollback (< 30 seconds):** Use **Vercel Deployments -> Instant Rollback** to promote the previous known-good production build immediately without rebuilding.
- **Database Rollback:** All migrations are additive/forward-compatible; if a data recovery is ever required, restore from the pre-deployment PostgreSQL snapshot / PITR timestamp as detailed in [ROLLBACK_AND_BACKUP.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ROLLBACK_AND_BACKUP.md).

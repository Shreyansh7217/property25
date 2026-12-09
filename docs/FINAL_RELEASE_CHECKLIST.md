# BhumiSetu — Final Pre-Deployment Release Checklist

**Release Candidate Verified:** 2026-11-19  
**Release Readiness Verdict:** **`READY FOR STAGING`** *(Codebase, production build, PostgreSQL schema, security controls, UI/UX, and E2E flows are 100% verified locally; staging/production hosting environment variables for managed PostgreSQL, Cloudinary, Resend SMTP/API, and cron reminders must be populated in the target hosting environment before public production cutover.)*

---

## 1. Engineering & Build Gates

- [x] `npm run env:validate -- --target=local` — **9/9 core checks passed, 0 errors**
- [x] `npm run typecheck` (`tsc --noEmit`) — **0 errors**
- [x] `npm run lint` (`eslint src tests --max-warnings=0`) — **0 errors, 0 warnings**
- [x] `npm test` (`vitest run`) — **38/38 test files, 199/199 tests passed** (including [tests/public-launch-mode.test.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/public-launch-mode.test.tsx))
- [x] `npm run build` (`next build`) — **Exit code 0**, clean production bundle (`102 kB` shared First Load JS)
- [x] Two-Surface Public Launch (`PUBLIC_LAUNCH_MODE="true"`) live audit — **Public Website + Super Admin Panel active; all 40 postponed `/dashboard/**` routes and public self-registration server-side blocked (`404`/`403`)**
- [x] GitHub + Vercel deployment infrastructure prepared: [vercel.json](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/vercel.json), [.github/workflows/ci-and-staging.yml](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.github/workflows/ci-and-staging.yml), [scripts/verify-deployment-env.mjs](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/verify-deployment-env.mjs), [.env.staging.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.staging.example), [.env.production.example](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/.env.production.example), and [STAGING_AND_PRODUCTION_LAUNCH_RUNBOOK.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/STAGING_AND_PRODUCTION_LAUNCH_RUNBOOK.md)

## 2. Critical & High-Priority Defect Sign-Off

- [x] **0 Open P0 Critical Defects** (BUG-001 through BUG-004 all fixed & live-verified)
- [x] **0 Open P1 High Defects** (BUG-005 through BUG-011 + BUG-021 all fixed & live-verified)
- [x] **0 Open P2 Medium Defects** (BUG-012 through BUG-017 + BUG-022 through BUG-025 all fixed & live-verified)
- [x] Non-blocking upstream `npm audit` major-version advisories documented in [BUG_REGISTER.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/BUG_REGISTER.md) (BUG-020)

## 3. Security, Privacy & SEO Readiness

- [x] RBAC enforced on all Admin, Broker, Owner, Agent, and Buyer routes (`27/27` security matrix passed)
- [x] Same-origin CSRF (`assertSameOrigin`) enforced on 100% of authenticated mutating APIs (121/121) + public `/api/monitoring/vitals`
- [x] Production HTTP security headers active (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`, `X-Powered-By` disabled)
- [x] Rate limiting active on login (`429` verified) and public vitals ingestion (`120 req/min`)
- [x] Dev-only `/dev-mail` route strictly disabled in production (`404`)
- [x] True HTTP `404` on unknown routes & nonexistent properties (soft-404 bug eliminated); `/robots.txt`, `/sitemap.xml`, and JSON-LD structured data verified
- [x] Zero secrets committed to repository; `.env.example` completely documents all 41 environment variables

## 4. Database & Operational Readiness

- [x] PostgreSQL 16 live with 15/15 Prisma migrations applied, zero schema drift
- [x] Data integrity audit: 0 missing media files, 0 orphan leads, 0 active listings without media, `0.150ms` active query execution
- [x] `/api/health` endpoint upgraded with DB ping, environment status, and `Cache-Control: no-store`
- [x] Backup, PITR, and rollback runbook documented in [ROLLBACK_AND_BACKUP.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ROLLBACK_AND_BACKUP.md)

## 5. UI/UX, Responsive & Accessibility Sign-Off

- [x] Zero horizontal overflow (`0 px`) across `320px`, `375px`, `768px`, `1280px`, and `1440px` viewports
- [x] Zero browser console errors, uncaught JS exceptions, or `>= 400` failed requests across all tested pages and 30 Chrome navigation cycles
- [x] All 19 desktop & mobile screenshots manually inspected; all visual overlaps/clipping fixed and re-verified
- [x] All 53 Admin Console pages wrapped cleanly in `<AdminShell>` with scrollable mobile drawer (`canScroll: true`)

## 6. External Hosting Pre-Cutover Tasks (Required in Staging / Production Host)

- [ ] Provision managed PostgreSQL 16 (`DATABASE_URL` with SSL) and run `npx prisma migrate deploy`
- [ ] Set `NEXT_PUBLIC_APP_URL`, `AUTH_TRUST_PROXY_HEADERS=true` (behind CDN/reverse proxy), and `ALLOW_LOCAL_MEDIA_UPLOADS=false`
- [ ] Configure Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) for production media uploads
- [ ] Configure transactional email (`RESEND_API_KEY` or SMTP + verified `EMAIL_FROM` domain SPF/DKIM/DMARC)
- [ ] Configure `CRON_SECRET` and schedule external cron invocation of `POST /api/crm/jobs/reminders` and `POST /api/notifications/process`
- [ ] Confirm `DEMO_MODE` / seed accounts are never seeded into the public production database
- [ ] Run post-deploy smoke verification against the staging URL (`/api/health`, login, search, property detail, admin overview) before flipping production DNS

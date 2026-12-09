# BhumiSetu — Comprehensive Pre-Deployment Audit

**Project:** BhumiSetu — Property Exchange  
**Stack:** Next.js `15.5.29` (App Router) • React `19.0.0` • TypeScript `5.7.3` • Tailwind CSS `3.4.17` • PostgreSQL 16 • Prisma `6.19.3`  
**Audit Date:** 2026-11-19  
**Audit Method:** Full codebase static inspection, live production server route sweep, PostgreSQL query/data integrity audit, security matrix probing, controlled load testing, and real headless Chrome visual & E2E verification across desktop and mobile viewports.

---

## 1. Platform Inventory Discovered

| Surface | Count | Details |
|---|---:|---|
| App Router `page.tsx` routes | **126** | 32 public, 40 multi-role dashboard, 53 admin console, 1 dev-only `/dev-mail` (returns `404` in production) |
| Utility / Infrastructure routes | **4** | `/robots.txt`, `/sitemap.xml`, `/icon.svg?v=bhumisetu1`, `/api/health` |
| API Route Handlers (`route.ts`) | **171** | 121 mutating endpoints (`POST`/`PUT`/`PATCH`/`DELETE`), 50 read-only endpoints |
| Database Migrations | **15** | 100% applied cleanly on PostgreSQL 16 (`bhumisetu_dev`), zero schema drift |
| Vitest Unit & Integration Suites | **37 files** | 195 test cases covering auth, RBAC, search, results, details, posting, owner/broker/CRM, CMS, media, notifications, SEO, and stabilization fixes |

---

## 2. Executive Summary of Audit Findings & Stabilization

A total of **25 issues** were identified across the full stack during this audit: **4 P0 critical**, **8 P1 high**, **10 P2 medium**, and **3 P3 polish/advisory**. **24 of 25 defects were repaired and verified live**; the single remaining item (**BUG-020**) is a non-blocking upstream major-version `npm audit` advisory tracked for a scheduled dependency upgrade window.

### Critical (P0) Issues Eliminated
1. **BUG-001 (375+ Missing Tailwind Design Tokens):** `bg-brand-primary`, `hover:bg-brand-primary-hover`, `font-heading`, `bg-surface-subtle`, and `shadow-modal` were absent from `tailwind.config.ts`, causing invisible white-on-white primary buttons across Notifications, Blog, Help, Calculators, Media Library, SEO, and Performance panels. **Repaired & verified in production CSS and live Chrome screenshots (`rgb(36, 99, 235)` Royal Blue with white foreground).**
2. **BUG-002 (P0 Privilege Escalation):** `GET /api/admin/settings/notifications` checked authentication without RBAC, allowing Buyer/Tenant accounts to read platform notification/provider settings. **Repaired with `assertPermission(actor, "admin:access_dashboard")` and verified `401` (unauth), `403` (buyer), `200` (admin).**
3. **BUG-003 (20 Mutating APIs Missing CSRF):** 20 authenticated `POST`/`PUT`/`PATCH`/`DELETE` handlers across Admin CMS, Admin Notifications, Admin SEO, Admin Performance, and User Notifications omitted `assertSameOrigin(request)`. **Repaired across all 20 routes + hardened `assertSameOrigin` for reverse-proxy headers and `NEXT_PUBLIC_APP_URL`. Verified `403` on cross-origin probes.**
4. **BUG-004 (Global Soft-404 Bug):** Root `src/app/loading.tsx`, `(public)/loading.tsx`, and `property/[slug]/loading.tsx` caused Next.js 15 to stream HTTP `200 OK` before `notFound()` or `redirect()` ran—even for search crawlers. **Repaired by removing the 3 root/slug streaming wrappers while retaining 14 targeted route `loading.tsx` skeletons. Verified true HTTP `404` on nonexistent routes, nonexistent properties, and `/dev-mail`, and true HTTP `307` on unauthenticated `/dashboard`.**

### High-Priority (P1) Stability, Architecture & UX Repairs
- **BUG-005 (Freeze & Cold-Compile Latency):** Enabled `experimental.optimizePackageImports` for `lucide-react` and all `@radix-ui/*` packages in `next.config.ts`, added `prefetch={false}` on secondary sidebar/footer navigation links, and added 14 layout-matched `loading.tsx` skeletons.
- **BUG-006 (Posting Wizard Fetch Cascade):** Fixed `localityId` dependency re-fetch loop, added 200ms debounce + `AbortController` on locality & taxonomy schema fetches, and eliminated state updates inside state updaters.
- **BUG-007 (Unprotected Public Telemetry Writes):** Added Same-Origin + IP rate-limiting (`120 req/min`) to `POST /api/monitoring/vitals`.
- **BUG-008 (Missing Security Headers):** Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control`, and `compress: true` in `next.config.ts`.
- **BUG-009 (Unbounded DB Queries & Duplicate Session Reads):** Added `React.cache()` per-request deduplication to `getCurrentActor()`, parallelized `DashboardLayout` queries via `Promise.all`, stabilized Prisma singleton caching, and added `take:` bounds to 7 unbounded `findMany()` service queries.
- **BUG-010 (Broken Post-Login Redirects):** Standardized `?redirectTo=` and `?next=` handling across `AuthScreen` and 5 calling flows with open-redirect protection (`safeRedirectPath`).
- **BUG-011 (Unscrollable Mobile Admin Drawer):** Added `overflow-y-auto` to `AdminShell` mobile `SheetContent` so all 34 admin items scroll smoothly on phones (`scrollHeight: 2151 > clientHeight: 812`).
- **BUG-021 (12 Dead-End Admin Routes Missing `<AdminShell>`):** Discovered via screenshot QA of `/admin/media`; wrapped all 12 unwrapped Admin pages (`/admin/media`, `/admin/settings/media`, `/admin/website/branding`, `/admin/website/pages/*`, `/admin/content/blog/*`, `/admin/content/categories`, `/admin/content/tags`, `/admin/support/tickets`) in `<AdminShell>` and demoted inner card `<h1>` tags to `<h2>`.

### Medium (P2) & Visual/A11y Repairs
- **BUG-012 / BUG-013:** Added `AbortController`, timeouts, inline `role="alert"` error banners with retry controls, Escape-key close, backdrop dismissal, and scroll lock to notification/media/contact/autocomplete widgets.
- **BUG-014 / BUG-015 / BUG-016 / BUG-017:** Fixed dual active sidebar highlighting via longest-prefix matching, added mobile notification bell (`< xl`), fixed nested `<main>` and duplicate `<h1>` violations, wired shared cache invalidation on CMS publish/unpublish & SEO redirect DELETE, set `/admin/leads` initial tab to `outbox`, and added 4 error boundaries (`global-error.tsx`, `admin/error.tsx`, `dashboard/error.tsx`, `property/[slug]/error.tsx`).
- **BUG-022 / BUG-023 / BUG-024 / BUG-025 (Visual & A11y QA Catches):** Fixed desktop homepage hero inset text overlap (`xl:pl-44`), fixed property card top-left badge collision with Share/Heart pills (`right-24`), fixed mobile 375px address clipping in `LocationDisplay` (`min-w-0 max-w-full break-words`), and promoted `OwnerOverviewView` hero heading to `<h1>`.

---

## 3. Scope Compliance Confirmation
- Zero new product features added; zero redesigns from scratch.
- PostgreSQL data preserved intact (existing seeded users, properties, agencies, CMS pages, media assets, and articles untouched).
- All security controls preserved or strengthened; zero hardcoded secrets; zero bypassed validations.

---

## 4. Cross-References
- [BUG_REGISTER.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/BUG_REGISTER.md)
- [COMPLETE_ROUTE_INVENTORY.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/COMPLETE_ROUTE_INVENTORY.md)
- [SECURITY_AUDIT.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/SECURITY_AUDIT.md)
- [DATABASE_INTEGRITY_REPORT.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/DATABASE_INTEGRITY_REPORT.md)
- [DEPLOYMENT_READINESS.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/DEPLOYMENT_READINESS.md)

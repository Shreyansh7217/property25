# BhumiSetu — Backend API Audit Report

**Total API Route Handlers Discovered**: **171** (`src/app/api/**/route.ts`)  
**State-Mutating Handlers (`POST`/`PUT`/`PATCH`/`DELETE`)**: **121**

---

## 1. Domain Coverage & Protection Summary

| API Namespace | Route Count | Auth / Access Policy | CSRF Same-Origin | Status |
|---|---:|---|---|---|
| `/api/auth/*` | 8 | Public auth entrypoints + rate limiting + opaque sessions | 100% Enforced | Verified |
| `/api/account/*` | 14 | Authenticated self-scoped (`actor.userId`) | 100% Enforced | Verified |
| `/api/admin/*` | 73 | RBAC `assertPermission` / `requireActor` (P0 gap fixed on `settings/notifications`) | **100% Enforced** (20 routes patched) | Verified |
| `/api/broker/*` | 19 | Broker / Agency RBAC + agency tenant scoping | 100% Enforced | Verified |
| `/api/buyer/*` | 2 | Buyer self-scoped (`senderId` / `visitorId`) | 100% Enforced | Verified |
| `/api/owner/*` | 10 | Owner self-scoped (`ownerId`) | 100% Enforced | Verified |
| `/api/media/*` | 14 | Public static/CDN file serving + HMAC-signed private docs + RBAC upload/manage | 100% Enforced | Verified |
| `/api/notifications/*` | 4 | Authenticated self-scoped (`userId`) | **100% Enforced** (3 routes patched) | Verified |
| `/api/properties/*` & `/api/search/*` | 8 | Public active-only listings (`status = ACTIVE, deletedAt = null`) | Enforced on `contact-reveal` | Verified |
| `/api/locations/*` & `/api/taxonomy/*` | 9 | Public active hierarchy & schemas | Read-only | Verified |
| `/api/enquiries` & `/api/support/tickets` | 3 | Public/Authenticated validated submission + deduplication + consent capture | 100% Enforced | Verified |
| `/api/website/*` | 3 | Published editorial articles, FAQs & help feedback | Enforced on feedback | Verified |
| `/api/crm/jobs/reminders` | 1 | Timing-safe `x-crm-cron-secret` OR Admin session | Enforced on session fallback | Verified |
| `/api/webhooks/whatsapp` | 1 | Meta verify token (`GET`) + HMAC-SHA256 signature (`POST`) | Signature-verified webhook | Verified |
| `/api/monitoring/vitals` | 1 | Same-origin + rate-limited (`120 req/min`) | **100% Enforced** (patched) | Verified |
| `/api/health` | 1 | Public readiness probe (`Cache-Control: no-store`, no secrets leaked) | Read-only | Verified |

---

## 2. Key Backend Repairs Executed

1. **CSRF Standardization**: Closed all 20 missing `assertSameOrigin(request)` gaps across CMS, Notifications, SEO, and Performance APIs; upgraded [src/lib/cms/http.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/cms/http.ts) so `AuthServiceError` maps cleanly to `403` instead of `500`.
2. **Proxy-Safe Origin Verification**: Updated [src/lib/auth/csrf.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/auth/csrf.ts) so reverse-proxied deployments (Vercel/NGINX) validate public `NEXT_PUBLIC_APP_URL` and trusted forwarded origins cleanly.
3. **Cache Tag Invalidation**: Wired `invalidatePublicMarketplaceCache` on CMS Page Publish/Unpublish, Navigation Publish, Site Settings Publish, and SEO Redirect Delete so public pages reflect editorial updates immediately.
4. **Health Probe Upgrade**: Updated [src/app/api/health/route.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/health/route.ts) to return `status`, `environmentMode`, `timestamp`, and `Cache-Control: no-store, max-age=0` (removing stale `phase: "01-foundation"`).
5. **Bounded Pagination**: Added explicit `take:` upper limits across 7 previously unbounded backend `findMany` queries.

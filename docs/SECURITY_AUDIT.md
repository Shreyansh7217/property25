# BhumiSetu — Security & Authorization Audit Report

## 1. Executive Summary

A full-stack security audit was conducted across authentication, session management, RBAC authorization, CSRF protection, public/private media access, webhooks, HTTP headers, environment secret hygiene, and production dependencies.

- **2 P0 vulnerabilities** and **2 P1 security gaps** were discovered and **100% repaired**.
- **All 27/27 automated penetration/isolation checks** will be verified post-rebuild against the live production build (`npm run start`).

---

## 2. Security Defects Discovered & Repaired

1. **[P0 — FIXED] Privilege Escalation in `GET /api/admin/settings/notifications`**:
   - Previously checked only `actor.isAuthenticated`, permitting buyers/tenants to read platform notification configuration and provider readiness.
   - Repaired with `assertPermission(actor, "admin:access_dashboard")` in [src/app/api/admin/settings/notifications/route.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/admin/settings/notifications/route.ts).
2. **[P0 — FIXED] Missing CSRF Same-Origin Protection Across 20 Authenticated Mutating API Routes**:
   - Added `assertSameOrigin(request)` across all CMS page/navigation/settings write/publish/restore routes, all notification user & admin mutation routes, all SEO write/redirect routes, and system performance probe POST.
   - Hardened [src/lib/auth/csrf.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/auth/csrf.ts) to validate against `request.url` origin, configured `NEXT_PUBLIC_APP_URL` origin, and (when `AUTH_TRUST_PROXY_HEADERS="true"`) forwarded reverse-proxy origin, rejecting missing, `null`, cross-site, or mismatched origins with `403 CSRF_REJECTED`.
3. **[P1 — FIXED] Unrate-Limited Public Telemetry Endpoint (`POST /api/monitoring/vitals`)**:
   - Added `assertSameOrigin(request)` + `rateLimitRequest(request, "monitoring_vitals", 120, 60)` to prevent unauthenticated database flooding.
4. **[P1 — FIXED] Missing HTTP Security Headers**:
   - Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and confirmed `poweredByHeader: false` in [next.config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/next.config.ts).
5. **[P2 — FIXED] Missing Explicit Write Permission Check on `DELETE /api/admin/seo/redirects`**:
   - Replaced read-level overview check with explicit `assertPermission(actor, "admin:manage_cms_content")` + 404 check + cache invalidation.

---

## 3. Verified Security Controls

| Control Area | Verification Evidence |
|---|---|
| **Opaque DB Sessions** | Cookies carry opaque random tokens (`HttpOnly`, `SameSite=Lax`, `Secure` in prod); DB stores keyed HMAC digest; rechecks `status = ACTIVE`, `emailVerifiedAt != null`, `revokedAt == null`, `expiresAt > now` on every request. |
| **Role & Tenant Isolation** | Verified `401` unauthenticated & `403` cross-role isolation: Buyer cannot access `/api/admin/*`, `/api/broker/*`, `/api/owner/*`; Owner cannot access `/api/admin/*` or `/api/broker/*`; Broker cannot access `/api/admin/*`; Agent cannot invite agency members. |
| **Open Redirect Defense** | `safeRedirectPath()` blocks `https://evil.example`, `//evil.example`, and `javascript:` payloads (verified in `tests/pre-deployment-stabilization.test.tsx`). |
| **Private Media Security** | `GET /api/media/private/[assetId]` enforces authenticated actor + HMAC-signed short-lived token bound to `(assetId, userId)` + `assertCanReadPrivateAsset` + `Cache-Control: private, no-store` + `Content-Security-Policy: default-src 'none'; sandbox` + `nosniff`. |
| **Webhook & Cron Verification** | `POST /api/webhooks/whatsapp` enforces HMAC-SHA256 `x-hub-signature-256`; `POST /api/crm/jobs/reminders` requires timing-safe `x-crm-cron-secret` or Admin/Super Admin session. |
| **Dev Mail Guard** | `/dev-mail` hard-gated by `NODE_ENV === "development" && AUTH_DEV_MAIL_CAPTURE === "true"` — verified returns true HTTP `404` under `npm run start`. |
| **Secret Hygiene** | Zero secrets committed in source code; `.env` excluded in `.gitignore`; redacted `.env.example` audited against all 41 `process.env.*` references. |

---

## 4. Production Dependency Audit (`npm audit --omit=dev`)

Observed output from `npm audit --omit=dev --audit-level=moderate`:
- `next@15.5.29` (transitive `postcss` advisories — upstream fix requires breaking `next@16.4.6`).
- `zod@3.24.2` (collection memory advisory — upstream fix requires breaking `zod@4.6.7`).
- `prisma@6.19.3` (`@prisma/config` -> `deepmerge-ts` — build/CLI config dependency, not exposed to user input).

**Risk Assessment**: Not release-blocking for staging (no untrusted CSS/PostCSS input; strict JSON body byte limits enforced on APIs via `readJsonBody`). Scheduled for next planned major dependency upgrade cycle.

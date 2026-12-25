# Property25 — Production Security & Privacy Review

> **Audit Date:** 17 December 2026
> **Program Phases:** Phase 47 (Security Center & Governance), Phase 49 (OWASP Security Hardening), Phase 50 (Final Release Validation)

---

## 1. Security Controls Verified (`Passed`)

| Control Domain | Implementation Details | Verification Status |
|---|---|---|
| **Session Management & Cookies** | Opaque server-verified DB sessions (`AuthenticationSession`), `httpOnly: true`, `sameSite: "lax"`, `secure: true` in production (`NODE_ENV === "production"`), signed with `AUTH_SECRET` (`>= 32` bytes). | `Passed` (`auth.test.ts`, `auth-routes.test.ts`) |
| **Role-Based Access Control (RBAC)** | Strict server-side route & API guards across `BUYER`, `TENANT`, `OWNER`, `BROKER`, `BUILDER`, `ADMIN`, `SUPER_ADMIN`. Cross-request caching disabled (`ttlMs = 0`) for all `AUTHORIZATION_MODELS`. | `Passed` (Live HTTP `401` denials across `7/7` Admin/Owner/Broker/Payment endpoints + Vitest suites) |
| **CSRF & Open-Redirect Protection** | Origin/Host verification (`AUTH_TRUST_PROXY_HEADERS` behind Vercel), open-redirect sanitization via `safeRedirectPath`. | `Passed` |
| **Stored-XSS Prevention on Structured Data (JSON-LD)** | Added OWASP-compliant `serializeSafeJsonLd` (`src/modules/seo/structured-data.ts`) escaping `<`, `>`, `&`, `\u2028`, `\u2029` across **all `16`** public JSON-LD pages. | `Fixed and retested` (`phase49-performance-security-qa.test.tsx`) |
| **HTTP Security Headers (`next.config.ts`)** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Permissions-Policy`, `X-DNS-Prefetch-Control: on`, `poweredByHeader: false`, production-only `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`). | `Passed` |
| **Private Media & Upload Security** | Magic-byte + MIME validation on uploads; HMAC `timingSafeEqual` verification for private media URLs; middleware blocks `/_next/image` proxy bypass (`403` verified live). | `Passed` |
| **Payment & Webhook Integrity** | Razorpay webhook and checkout signatures verified using HMAC-SHA256 `timingSafeEqual`; invalid webhook signature returns `400` (verified live); live money blocked unless `RAZORPAY_LIVE_MODE_APPROVED="true"`. | `Passed` |
| **Production Surface Hygiene** | Internal showroom/dev routes return `404` in production; `0` secrets exposed in `NEXT_PUBLIC_*` client env references; `0` stray `console.log()` calls in `src/{app,components,modules}/`; `robots.txt` blocks `/admin`, `/dashboard`, `/account/`, `/api/`, `/complete-profile`, `/design-system/`, `/broker/{login,onboarding,status}`. | `Passed` |
| **Audit Logging** | Super Admin user, property moderation, monetization, feature-flag, and security actions emit structured `AuditLog` entries with actor, action, resource, and timestamp. | `Passed` (`phase47` suite) |

---

## 2. Disclosed Security Risks & Open Items (Honest Assessment)

### A. Dependency Advisories (`npm audit --omit=dev`)
Running `npm audit --omit=dev` currently reports **9 advisories** (`3` moderate, `6` high):
1. **`mongodb` OIDC host confusion (`GHSA-c5cf-gf4q-92vj`)**: Non-OIDC MongoDB Atlas `mongodb+srv://` connections are unaffected; a non-breaking patch upgrade (`npm audit fix` / `mongoose` minor bump) is available and recommended during the pre-launch maintenance window.
2. **`next` nested `postcss` (`<= 8.5.22`)**: Resolving requires upgrading `next` from `15.5.29` to `16.x` (breaking major release — deferred to post-launch upgrade roadmap).
3. **`zod` (`< 4.6.6`)**: Resolving requires migrating `zod` from `3.24.2` to `4.x` (breaking schema API migration — deferred to post-launch upgrade roadmap).

### B. Content-Security-Policy Mode
- `Content-Security-Policy` is currently served as **`Content-Security-Policy-Report-Only`** with violation telemetry routed to `/api/security/csp-report`.
- **Owner Action Required:** After verifying clean staging/production checkout, Firebase Auth, Cloudinary upload, and map rendering with zero unexpected reports, set `CSP_ENFORCE="true"` in Vercel Production Environment.

### C. Production Environment Hardening Required Before Cutover
Running `npm run preflight:prod` locally flags local development defaults that **must** be replaced in Vercel Production:
- Unique cryptographically random `AUTH_SECRET` (`openssl rand -base64 48`)
- `NEXT_PUBLIC_APP_URL="https://<your-production-domain>"`
- `AUTH_TRUST_PROXY_HEADERS="true"`
- `AUTH_DEV_MAIL_CAPTURE="false"`
- `ALLOW_DEV_SEED="false"`
- `ALLOW_SUPER_ADMIN_BOOTSTRAP="false"` (immediately after initial Super Admin creation)
- `ALLOW_LOCAL_MEDIA_STORAGE="false"` (with Cloudinary or AWS S3 configured)
- `CRON_SECRET` (`>= 16` random chars)

---

## 3. Privacy, Consent & Real Estate Compliance Checklist (Owner Legal Sign-Off Required)

- **Exact Address & Phone Masking:** Public property listings display locality/city hierarchy while keeping exact flat/unit street address and personal owner phone numbers private until controlled enquiry/lead flows.
- **₹25 Registration Campaign Consent:** Clearly discloses `"No payment is being collected now"` and requires explicit opt-in consent linking to Privacy Policy & Terms before collecting phone/WhatsApp interest.
- **Mandatory Legal & Business Review Before Commercial Launch:**
  - Verify official business legal entity name, registered address, grievance officer contact, and official support email/phone on `/contact`, `/privacy-policy`, `/terms-of-use`, `/cookie-policy`, `/disclaimer`, `/listing-policy`, and `/grievance-redressal`.
  - Confirm RERA disclaimer wording and ₹99 Owner / ₹25 Broker (min 5) / ₹25 Early-Access Offer commercial terms with legal counsel.
  - Ensure Indian DPDP Act consent & data-deletion handling procedures are assigned to an operational owner.

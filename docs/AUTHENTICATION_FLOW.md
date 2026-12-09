# Authentication and Session Flow

## Account creation

`POST /api/auth/register` validates a strict account profile, hashes the password with Node.js scrypt, creates an unverified account, and writes an HMAC-digested one-time email token. It never returns the token to the browser. Registration is limited to BUYER, TENANT, OWNER, BROKER, and BUILDER. Administrative roles cannot be requested publicly.

The first email address must be verified before login. When Resend is configured, verification and recovery links are sent through its API. Local development can opt into a private capture inbox with `AUTH_DEV_MAIL_CAPTURE=true`; captured mail is written under `.local-mail/` and served at `/dev-mail` only while the development server is running. With neither provider configured, account creation can succeed but remains pending, and the UI says that no email was sent. There is no SMS OTP adapter in this repository; phone numbers are collected for contact, not claimed as verified.

Broker and builder accounts start with a BUYER assignment and a PENDING_REVIEW professional assignment. They can complete and submit business information. Only an administrator with review permission can approve the business verification and activate the matching BROKER or BUILDER role.

## Sign-in, role selection, and logout

`POST /api/auth/login` verifies the password, account status, and verified email. It rotates the browser to a random 256-bit opaque session token. Only its HMAC digest is stored in `AuthenticationSession`; authorization reloads the account, active role assignments, and verified organization memberships from PostgreSQL on protected requests. The cookie is HttpOnly, SameSite=Lax, scoped to `/`, and Secure in production. Persistent sessions last 30 days; browser sessions expire server-side after 12 hours.

Role selection is stored per session and must match an active `RoleAssignment`. Changing account privileges or business approval state is checked against the database. Password changes and recovery revoke all active sessions. Users can inspect and revoke sessions from `/dashboard/sessions`; logout revokes the current server record and clears the cookie.

## Recovery and contact changes

- `POST /api/auth/forgot-password` always uses a generic response. An eligible verified account receives a single-use link that expires in one hour.
- `POST /api/auth/reset-password` consumes the token atomically, changes the password, revokes sessions, and invalidates other reset tokens.
- `POST /api/account/email` starts a new-address confirmation; the old address remains authoritative until the new address is verified. Completing the confirmation revokes every active session.
- `POST /api/auth/resend-verification` returns a generic response to avoid revealing whether an account exists.

Tokens are placed in URL fragments by email (`#token=...`), read by the page, removed from browser history, then sent in a same-origin POST body. Token values are never query parameters or server logs.

## Abuse and request protections

All browser mutations require an exact same-origin `Origin` and reject `Sec-Fetch-Site: cross-site`. Auth attempts use an atomic PostgreSQL fixed-window limiter keyed by HMACed identifiers. Request bodies are capped at 20 KB. Password work uses a two-job process cap; durable rate limiting remains shared across app instances. Set `AUTH_TRUST_PROXY_HEADERS=true` only behind a proxy that overwrites the forwarded client headers.

## Local provisioning

There is no default admin account or password. After applying migrations, set `AUTH_SECRET` to at least 32 random bytes and run `ALLOW_SUPER_ADMIN_BOOTSTRAP=true npm run auth:bootstrap-admin` in an interactive terminal. The command creates a single verified SUPER_ADMIN with a hidden password prompt and refuses to run once an active SUPER_ADMIN exists. Never keep the bootstrap flag enabled after provisioning.

## Environment

- `AUTH_SECRET`: required for session/token digests and rate-limit keying. Rotating it invalidates current cookies and outstanding links.
- `SESSION_COOKIE_NAME`: optional cookie name.
- `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM`: real transactional mail delivery.
- `AUTH_DEV_MAIL_CAPTURE=true`: development-only local inbox; do not enable in production.
- `AUTH_TRUST_PROXY_HEADERS=true`: use only when the trusted edge proxy overwrites forwarded IP headers.

## Verification limits

Full registration, login, email, session, role, and admin review flows require PostgreSQL and configured `AUTH_SECRET`. Email delivery also requires Resend or explicit local mail capture. Phone OTP requires an SMS provider adapter and is not implemented. The repository's local PostgreSQL service was unreachable during this implementation, so migrations and database-backed end-to-end flows remain unapplied and unverified.


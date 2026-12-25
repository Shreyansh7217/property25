# 02 — Authentication Capability Matrix

Every authentication capability verified strictly against actual backend implementation — **zero unsupported methods were fabricated**.

| Capability | Exists? | Actual Provider / Mechanism | Frontend Entry Point | Backend Endpoint | Validation / Security Rules | Phase 26 UI Action |
| --- | --- | --- | --- | --- | --- | --- |
| **Email + Password Login** | **Yes** | Server `scrypt` + HTTP-only session cookie | `/login`, `/broker/login`, `AuthDialog` | `POST /api/auth/login` | Valid email, non-empty password, explicit `VIEWER`/`LISTER` choice, rate limited | **Redesigned** |
| **Viewer Mobile Entry on Login** | **Yes** | `loginSchema` + `normalizePhoneNumber` (no OTP for Viewers) | `AuthFlowForm` (`accountIntent=VIEWER`) | `POST /api/auth/login` | 10-digit Indian `[6-9]\d{9}` -> `+91` or valid E.164 | **Upgraded (`PhoneNumberInput`)** |
| **Email + Password Signup** | **Yes** | `publicListingRegistrationSchema` + email verification link | `/register`, `AuthDialog` | `POST /api/auth/register` | `>= 12` char passphrase, confirm match, phone, role-specific fields, required `termsAccepted: true` | **Redesigned** |
| **Google Sign-In** | **Yes** (env-gated) | Firebase Auth Google Popup + server token verify | `AuthFlowForm` & `AuthDialog` | `POST /api/auth/firebase-google` | Requires `NEXT_PUBLIC_FIREBASE_*`; enforces role/phone/terms rules | **Refined** |
| **Phone SMS OTP Verification** | **Yes** (Listers / non-Viewers) | Brevo Transactional SMS (default, 6-digit HMAC-SHA256) or Twilio Verify | `/complete-profile` (`PhoneCompletion`) | `POST /api/account/phone/send` & `/verify` | 60s resend cooldown (`429`), 10-min expiry (`600s`), max 5 attempts/challenge, max 5 sends/hr | **Rebuilt with 6-slot `OtpInputGroup`, masked phone & 60s countdown** |
| **Viewer Phone Completion (No OTP)** | **Yes** | `saveViewerPhone()` | `/complete-profile` (`requireOtp=false`) | `POST /api/account/phone/save` | E.164 phone uniqueness check, rate limited (`20/hr`) | **Redesigned** |
| **Passwordless Mobile OTP Login** | **No** | Not supported by `/api/auth/login` | N/A | N/A | N/A | **Not fabricated** |
| **Apple / Facebook / LinkedIn / Passkeys** | **No** | Not configured | N/A | N/A | N/A | **Not fabricated** |
| **Email Verification** | **Yes** | Opaque 40–60 char URL fragment token | `/verify-email` | `POST /api/auth/verify-email` & `/resend-verification` | Single-use token stripped from `location.hash` | **Refined layout** (full security flow in Prompt 27) |
| **Password Recovery / Reset** | **Yes** | Opaque 1-hr single-use email token | `/forgot-password`, `/reset-password` | `POST /api/auth/forgot-password` & `/reset-password` | Anti-enumeration generic response | **Refined entry** (full security flow in Prompt 27) |
| **Remember Me** | **Yes** | Persistent vs session HTTP-only cookie | `/login`, `AuthDialog` | `POST /api/auth/login` (`rememberMe`) | Cookie flags preserved | **Refined** |
| **Role Selection** | **Yes** | `VIEWER` (`BUYER`) vs `LISTER` (`BROKER` / `OWNER`) | `/login`, `/register`, `AuthDialog` | `POST /api/auth/register` | Server-enforced; `SUPER_ADMIN` never public | **Redesigned with non-color indicators** |
| **Broker Onboarding / Status** | **Yes** | Auto-approved broker activation / status review | `/broker/onboarding`, `/broker/status` | `POST /api/account/broker-application` | Authenticated users only; preserves conflict checks | **Redesigned** |
| **Logout** | **Yes** | Server session revocation + cookie clear | `HeaderAccountMenu`, Dashboards | `POST /api/auth/logout` | Clears HTTP-only cookie immediately | **Preserved** |

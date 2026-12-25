# 17 — Privacy & Security Findings

**Scope:** Public website data exposure, contact privacy boundaries, consent integrity, form security, and error handling verified across Phases 01–25.

## 1. Verified Privacy & Security Controls

1. **Zero Public Exposure of Private Contact Details:**
   - Property cards and public PDP HTML omit personal owner/broker mobile numbers, personal email addresses, and exact private street addresses (`Property.privateAddress`).
   - Verified in `tests/listing-payments-database.test.ts` (63/63 PASS), `tests/phase19-conversion-experience.test.tsx`, and live PDP inspection (`screenshots/desktop/property-details.png`).
   - Direct media and exact location coordinates remain gated for signed-in Viewers (mobile provided, OTP not required for Viewers) as accurately documented in the verbatim `/privacy-policy` disclosure.
2. **Explicit, Non-Bundled Consent Boundaries:**
   - **Contact / Support Desk (`/contact`, `/support`, `/report-listing`):** Clearly labels the support-handling consent notice as strictly required to process and respond to the inquiry under `/privacy-policy` and explicitly states `(No promotional marketing opt-in is included.)`.
   - **₹25 Early-Access Offer:** Preserves once-per-browser popup behavior, explicit opt-in consent wording (`getEarlyAccessConsentText`), consent timestamp storage, and transparent disclosure that no payment is collected during interest registration.
   - **Property Enquiries:** Preserves immutable `ContactConsentRecord` persistence (`POST /api/enquiries`).
3. **Zero Fabricated Credentials or Insecure Error Disclosures:**
   - `src/app/not-found.tsx` and `src/app/error.tsx` display safe recovery copy and opaque Next.js `error.digest` references only — zero stack traces, SQL/Prisma errors, or internal environment paths.
   - `SiteFooter` suppresses `/api/health` in all modes and suppresses `/dashboard/*` and `/register` in `publicLaunchMode`.
   - Zero unverified social URLs, phone numbers, or third-party tracking scripts injected.
4. **Local-Only Financial Calculations:**
   - All 7 property calculators (`/resources/*`) compute purely in browser memory without persisting user income, loan, or budget figures to any server.
5. **Safe QA Verification Discipline:**
   - Zero real support tickets, enquiries, OTPs, payments, or listings were created during Phase 25 browser QA.

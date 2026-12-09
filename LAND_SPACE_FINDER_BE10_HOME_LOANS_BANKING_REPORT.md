# LAND SPACE FINDER — BE-10 OF 14 FINAL ENGINEERING & COMPLIANCE REPORT

## Enterprise Home Loan & Banking Ecosystem Foundation

- **Platform:** LAND SPACE FINDER (Indian Real Estate Marketplace & Future PropTech Operating System)
- **Phase:** `BE-10 OF 14` — Home Loan Discovery, Verified Bank/NBFC Partner Catalog, Loan Products, Eligibility Estimation, EMI Integration, Consent-Based Applications, Document Checklists, Partner Referral Engine, Signed Lender Callbacks, Super Admin Home Loans Workspace, Regulatory Compliance & End-to-End Verification
- **Audit & Verification Date:** November 26, 2026
- **Runtime Stack:** Next.js `15.5.29` (App Router) · React `19.0.0` · TypeScript `5.7.3` · Tailwind CSS `3.4.17` · MongoDB Atlas (`landspacefinder`) via Mongoose · Vitest `3.2.7` · Playwright Chromium
- **Live Public Launch State:** `PUBLIC_LAUNCH_MODE=true` — **100% PRESERVED** (`http://localhost:3005` verified live)

---

## Executive Feature Status Classification Matrix

Every capability in BE-10 is explicitly classified using the required truthful status labels (code completion is strictly distinguished from live bank partnerships, production credentials, private document storage, and legal approval):

| Capability / Module | Accurate Status Classifications |
|---|---|
| Existing Public Financial Calculators (`/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/down-payment-calculator`, `/resources/home-loan-comparison`, `/resources/buying-cost-calculator`, `/resources/stamp-duty-calculator`) | `ALREADY IMPLEMENTED` · `REUSED` |
| Existing EMI & Loan Math Engine (`src/lib/calculators/emi-and-loan-engine.ts`) & Prefill Helpers (`src/lib/calculators/prefill-params.ts`) | `ALREADY IMPLEMENTED` · `REUSED` |
| Property Detail Page EMI & Down-Payment Calculator Prefill Links (`src/components/property/detail/property-price-area-breakdown.tsx`) | `ALREADY IMPLEMENTED` · `REUSED` |
| Authentication, Session Cookies, CSRF Protection, Rate Limiting, `AdminShell` & `prisma.auditLog` | `ALREADY IMPLEMENTED` · `REUSED` |
| MongoDB Home Loan Models (`lending_partners`, `bank_loan_products`, `loan_applications`, `loan_application_events`, `loan_partner_referrals`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Strict Zod Validation & Sensitive Field Blocking (`src/validations/home-loans.ts`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` |
| Default-Deny Rollout Gate (`src/modules/home-loans/rollout-gate.ts`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` |
| Stateless Preliminary Eligibility Estimator (`POST /api/home-loans/eligibility`) | `IMPLEMENTED DURING BE-10` · `REUSED` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Bank/NBFC Partner Catalog & Source-Verified Loan Products (`src/modules/home-loans/catalog-service.ts`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `USING EXPLICIT MOCK DATA` (isolated test DB only, dropped) · `BASED ON VERIFIED LENDER DATA` (architecture enforced; 0 live production rows) · `WAITING FOR BANK PARTNERSHIP` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Fair Neutral Comparison & Rate Staleness Engine (`src/modules/home-loans/eligibility-and-comparison.ts`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Consent-Based Loan Application Intake, Tracking & DPDP Consent Withdrawal (`src/modules/home-loans/application-service.ts`, `/home-loans*`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `REQUIRES LEGAL REVIEW` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Qualified Document Checklists (Role-Aware, Uploads Disabled) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Private Encrypted Loan Document Upload Vault | `NOT LIVE` · `WAITING FOR PROVIDER CREDENTIALS` · `REQUIRES LEGAL REVIEW` · `INTENTIONALLY LOCKED` |
| Partner Referral Engine & Adapter Interface (`src/modules/home-loans/partner-adapter.ts`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `USING EXPLICIT MOCK DATA` (non-prod `TEST_MOCK_ADAPTER` only) · `WAITING FOR BANK PARTNERSHIP` · `WAITING FOR PROVIDER CREDENTIALS` · `REQUIRES LEGAL REVIEW` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Signed Lender Callback Webhook (`POST /api/webhooks/lenders/[partnerCode]`) | `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `WAITING FOR BANK PARTNERSHIP` · `WAITING FOR PROVIDER CREDENTIALS` · `INTENTIONALLY LOCKED` · `NOT LIVE` |
| Super Admin Home Loans Workspace (`/admin/home-loans*` & `/api/admin/home-loans/*`) | `IMPLEMENTED DURING BE-10` · `REUSED` (`AdminShell`) · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE` · `PRODUCTION-READY AFTER APPROVAL` |
| Credit Bureau Integration (CIBIL / Experian / Equifax / CRIF) | `NOT LIVE` · `WAITING FOR PROVIDER CREDENTIALS` · `REQUIRES LEGAL REVIEW` · `INTENTIONALLY LOCKED` |
| Real Bank / NBFC Live Loan Approvals, Disbursements, or Commissions | `NOT LIVE` · `WAITING FOR BANK PARTNERSHIP` · `REQUIRES LEGAL REVIEW` |

---

## SECTION A — EXISTING SYSTEM

### 1. Repository Audit
A comprehensive read-only audit of `/Users/sumitthakur/Desktop/99 Acres Replica` established the pre-BE-10 platform architecture:
- **Framework & Database:** Next.js `15.5.29` App Router, React `19.0.0`, TypeScript `5.7.3`, Tailwind CSS `3.4.17`, MongoDB Atlas (`landspacefinder`) accessed through Mongoose models (`src/models/`) and a Prisma-compatible repository adapter (`src/lib/prisma.ts`).
- **Existing Governance & Feature Locks:** `src/modules/features/registry.ts` and `src/modules/features/service.ts` govern active vs. locked capabilities alongside `PUBLIC_LAUNCH_MODE=true`. Prior phases (`BE-06` Stamp Duty rollout gate, `BE-07` Account Ecosystem, `BE-08` Broker/Agency/Builder CRM, `BE-09` Monetization & Billing) established the default-deny `is*ModuleEnabled()` rollout gate pattern and `AdminShell` locked workspace pattern.
- **Security Controls Already Present:** Server-side session cookies (`getCurrentUser` / `requireRole`), CSRF origin validation (`validateCsrfRequest`), rate limiting (`enforceRateLimit`), centralized audit logging (`prisma.auditLog`), and CSP security headers (`next.config.ts`).

### 2. Existing Financial Calculator Status
**Status:** `ALREADY IMPLEMENTED` · `REUSED` · **100% ACTIVE IN PUBLIC LAUNCH MODE**
- Public calculator routes audited in `src/app/(public)/resources/`:
  - `/resources` (Calculators Hub)
  - `/resources/emi-calculator` — Home Loan EMI, Amortization & Part-Prepayment Calculator
  - `/resources/affordability-calculator` — Property Affordability Planner
  - `/resources/down-payment-calculator` — Down Payment & LTV Planner
  - `/resources/home-loan-comparison` — Side-by-Side Home Loan Offer Comparison Tool
  - `/resources/buying-cost-calculator` — Complete Property Buying Cost Breakdown
  - `/resources/stamp-duty-calculator` — State Stamp Duty & Registration Estimator
  - `/resources/area-converter` and `/resources/rental-yield-calculator`
- Core engine audited in `src/lib/calculators/emi-and-loan-engine.ts` (`731` lines) containing pure deterministic functions: `computeRawMonthlyEmi`, `calculateDetailedEmi`, `calculateLoanPrepayment`, `calculateDetailedAffordability`, `calculateDownPaymentPlan`, and `compareHomeLoanOffers`.
- Zero regressions introduced; all public calculator routes remain untouched and publicly accessible.

### 3. Existing Loan-Related Features
**Status:** `ALREADY IMPLEMENTED` · `REUSED`
- `src/lib/calculators/prefill-params.ts` provides URL prefill query helpers from property prices to the EMI and Down Payment calculators.
- `src/components/property/detail/property-price-area-breakdown.tsx` links published property detail pages directly to the EMI and Down Payment calculators using property-price prefill parameters.
- No prior bank/NBFC partner catalog, verified loan product collection, consent-based loan application intake, lender referral adapter, or Super Admin Home Loans workspace existed prior to BE-10.

### 4. Database Baseline
Captured prior to any BE-10 code execution in `be10-before-snapshot.json` (`2026-11-26T11:38:27.752Z`, DB: `landspacefinder`):
- **Total Collections Before:** `121`
- **Existing Home Loan / Banking Collections Before:** `0` (`lending_partners`, `bank_loan_products`, `loan_applications`, `loan_application_events`, and `loan_partner_referrals` did not exist).
- **Baseline Document Counts:**
  - `users`: `8`, `organizations`: `2`, `properties`: `8`, `projects`: `1`, `enquiries`: `5`, `leads`: `5`, `cms_assets`: `28`, `audit_logs`: `244`, `contact_consent_records`: `0`, `platform_feature_flags`: `2`.
- **`platform_feature_flags` Baseline:**
  - `admin_enquiries_and_listing_requests`: `READY_TO_ENABLE` (`2026-11-24T12:08:44.577Z`)
  - `buyer_dashboard`: `ACTIVE` (`2026-11-25T13:03:27.146Z`)

### 5. Components Reused
- **Financial Math:** `calculateDetailedEmi`, `calculateDetailedAffordability`, `calculateDownPaymentPlan` from `src/lib/calculators/emi-and-loan-engine.ts`.
- **Property Data:** `prisma.property.findUnique` for safe published-property snapshot prefill on loan applications (zero duplication of property models).
- **Authentication & RBAC:** `getCurrentUser`, `requireRole` from `src/lib/auth/session.ts` (`SUPER_ADMIN` enforcement on admin APIs/pages; authenticated applicant enforcement on personal application routes).
- **Security & Request Guards:** `validateCsrfRequest`, `enforceRateLimit`, `getClientIp`.
- **Audit Trail:** `prisma.auditLog.create` wrapped with financial PII redaction (`src/modules/home-loans/audit.ts`).
- **UI Layouts:** Existing `AdminShell` (`src/components/admin/admin-shell.tsx`) for Super Admin pages and `(public)` layout (`SiteHeader` / `SiteFooter`) for gated Home Loan discovery/apply/tracking pages — with **zero edits** to navigation bars, headers, footers, or locked sidebar menus.

### 6. Files Modified vs. Files Created
- **Existing Production Files Modified:** **`0` existing files modified** (`src/modules/features/registry.ts`, `src/modules/features/service.ts`, `.env`, `AdminShell`, `SiteHeader`, `DashboardFrame`, existing public calculators, and existing CRM/Billing modules were **100% untouched**).
- **New Files Created During BE-10 (`38` files, `6,517` total lines):**
  - **Models & Validation (`2` files):** `src/models/HomeLoan.ts` (`586` lines), `src/validations/home-loans.ts` (`281` lines).
  - **Domain Modules (`8` files in `src/modules/home-loans/`):** `errors.ts` (`74`), `rollout-gate.ts` (`92`), `state-machine.ts` (`119`), `audit.ts` (`87`), `eligibility-and-comparison.ts` (`568`), `partner-adapter.ts` (`171`), `catalog-service.ts` (`432`), `application-service.ts` (`929`).
  - **API Routes (`14` files):**
    - `src/app/api/home-loans/{eligibility,products,applications,applications/[id],applications/[id]/consent-withdraw}/route.ts` (`5` routes)
    - `src/app/api/webhooks/lenders/[partnerCode]/route.ts` (`1` route)
    - `src/app/api/admin/home-loans/{partners,partners/[id],products,products/[id],applications,applications/[id],applications/[id]/refer,reports}/route.ts` (`8` routes)
  - **UI Components (`3` files):** `src/components/admin/admin-home-loans-locked.tsx` (`80`), `src/components/admin/admin-home-loans-console.tsx` (`767`), `src/components/home-loans/home-loan-discovery-and-apply.tsx` (`660`).
  - **Gated Pages (`8` files):**
    - `src/app/admin/home-loans/{page,partners/page,products/page,applications/page,applications/[id]/page}.tsx` (`5` pages)
    - `src/app/(public)/home-loans/{page,apply/page,applications/[id]/page}.tsx` (`3` pages)
  - **Automated Tests (`3` files):** `tests/be10-financial-and-catalog.test.ts` (`314`), `tests/be10-applications-security-and-callbacks.test.ts` (`276`), `e2e/home-loans-and-locks.spec.ts` (`325`).

---

## SECTION B — FINANCIAL ENGINE

### 7. EMI Calculator Verification
**Status:** `ALREADY IMPLEMENTED` · `REUSED` · `TESTED IN ISOLATION`
- Verified reducing-balance EMI consistency between `src/lib/calculators/emi-and-loan-engine.ts` and the BE-10 eligibility & product comparison layers:
  - ₹50,00,000 at `8.50%` p.a. for `20` years (`240` months) produces exact monthly EMI **₹43,391** with zero rounding drift across the amortization schedule.
  - Zero-interest (`0%`) edge case safely divides principal evenly across months (`principal / months`) without `NaN` or division-by-zero errors.
  - Prepayment and full amortization calculations remain untouched and tested.

### 8. Eligibility Estimation
**Status:** `IMPLEMENTED DURING BE-10` · `REUSED` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE`
- Implemented `estimatePreliminaryLoanEligibility()` in `src/modules/home-loans/eligibility-and-comparison.ts` and exposed via `POST /api/home-loans/eligibility`.
- **Strictly Stateless & Educational:** Performs zero database writes, logs zero financial inputs, and displays explicit non-sanction disclaimers ("Illustrative estimate only — not a lender approval, sanction quote, or credit bureau check").
- Computes conservative FOIR-constrained maximum EMI capacity (adjusted by employment profile, co-applicant income, and existing obligations), indicative loan range (conservative vs. standard), maximum affordable property budget, and exact Indian-currency breakdown.
- Explicitly rejects extreme/invalid inputs (zero income, negative obligations, out-of-range tenure/rate, or obligations exceeding safe income ratios, returning `0` eligible loan rather than fabricating approval).

### 9. Affordability Calculation
**Status:** `ALREADY IMPLEMENTED` · `REUSED` · `TESTED IN ISOLATION`
- Reuses `calculateDetailedAffordability()` from `src/lib/calculators/emi-and-loan-engine.ts` directly inside `estimatePreliminaryLoanEligibility()`, guaranteeing identical affordability math between `/resources/affordability-calculator` and `/home-loans`.

### 10. Down Payment / LTV Logic
**Status:** `ALREADY IMPLEMENTED` · `REUSED` · `TESTED IN ISOLATION`
- Reuses `calculateDownPaymentPlan()` from `src/lib/calculators/emi-and-loan-engine.ts` alongside RBI-aligned LTV guidance bands (`≤ ₹30L -> up to 90%`, `₹30L–₹75L -> up to 80%`, `> ₹75L -> up to 75%` indicative caps) so buyers see both the FOIR-constrained loan cap and the LTV-constrained cap (`effectiveEligibleLoan = min(foirCap, ltvCap)`), highlighting any down-payment shortfall transparently.

### 11. Financial Precision
- All monetary figures are computed in INR using deterministic `Math.round` / integer-rupee boundaries without floating-point display artifacts (`₹` formatted via Indian numbering system `en-IN`).
- Interest rates are validated within realistic bounds (`0%–36%` for calculators, `4%–24%` for verified home loan product schedules) with explicit `minInterestRatePct <= maxInterestRatePct` invariants.

### 12. Calculator Regression Tests
- All existing calculator unit tests plus `18` new BE-10 financial/catalog unit tests in `tests/be10-financial-and-catalog.test.ts` passed (`79 / 79` Vitest suites, `538 / 538` tests passed).
- Playwright Desktop & Mobile tests verified `/resources/emi-calculator` live on port `3005` (`0px` overflow, interactive calculation visible, zero console errors).

---

## SECTION C — BANK / NBFC CATALOG

### 13. Lender Data Model
**Status:** `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE`
- Defined `LendingPartnerModel` (`lending_partners` collection) in `src/models/HomeLoan.ts`:
  - Unique `partnerCode`, `legalEntityName`, `publicDisplayName`, `lenderType` (`PUBLIC_SECTOR_BANK`, `PRIVATE_SECTOR_BANK`, `HOUSING_FINANCE_COMPANY`, `NBFC`, `COOPERATIVE_BANK`), `regulatoryRegistrationNumber`, `officialWebsiteUrl`, `officialRateScheduleUrl`, `logoUrl` + `logoRightsVerified` (required `true` before storing external logos), `serviceableCities`, `partnershipStatus`, `adapterType`, `webhookEnabled`, `disclosureText`, and full audit timestamps.

### 14. Partner Classification
- Strict explicit partnership states prevent claiming uncontracted banks as partners:
  - `INFORMATIONAL_DIRECTORY_ONLY` — educational catalog listing only; **cannot receive referrals**.
  - `ONBOARDING_PENDING_AGREEMENT` — contract/integration pending; **cannot receive referrals**.
  - `ACTIVE_FOR_AUTHORIZED_REFERRALS` — eligible for explicit consent-based referral only after written agreement, legal approval, and verified adapter configuration.
  - `PAUSED` / `DISABLED` — blocked from new referrals and public discovery.

### 15. Loan Product Model
- Defined `BankLoanProductModel` (`bank_loan_products` collection) in `src/models/HomeLoan.ts`:
  - Linked to `LendingPartner`, supporting `productCode`, `productName`, `loanCategory` (`HOME_PURCHASE`, `HOME_CONSTRUCTION`, `PLOT_PLUS_CONSTRUCTION`, `BALANCE_TRANSFER`, `HOME_EXTENSION_RENOVATION`, `NRI_HOME_LOAN`), `rateType` (`FLOATING`, `FIXED`, `HYBRID`), `benchmarkType` (`REPO_LINKED_RLLR`, `EBLR`, `MCLR`, `PLR`, `FIXED_SCHEDULE`), nullable `minInterestRatePct` / `maxInterestRatePct`, `minLoanAmountInr`, `maxLoanAmountInr`, `minTenureYears`, `maxTenureYears`, `processingFeeDisclosure`, `prepaymentPolicyDisclosure`, `kfsUrl`, `isSponsoredPlacement` (strictly separated per RBI 2025), publication workflow (`DRAFT` -> `PUBLISHED` -> `ARCHIVED`), and immutable `versionHistory[]` snapshots on every rate or term edit.

### 16. Interest Rate Provenance
- Every loan product requires provenance metadata: `officialSourceUrl` (strict HTTPS validation via Zod), `sourceType` (`OFFICIAL_LENDER_WEBSITE`, `OFFICIAL_RATE_CARD_PDF`, `PARTNER_API_FEED`, `MANUAL_VERIFIED_SCHEDULE`), `rateEffectiveDate`, `lastVerifiedAt`, `verifiedByAdminId`, and `rateValidityWindowDays` (default `30` days).
- Missing rates are **never fabricated**: when `minInterestRatePct` / `maxInterestRatePct` are omitted, the catalog explicitly surfaces `RATE_UNAVAILABLE` with guidance to check the lender's official website or Key Facts Statement (KFS).

### 17. Rate Refresh Logic
- Implemented `evaluateLoanProductRateStatus()` in `src/modules/home-loans/eligibility-and-comparison.ts`:
  - Classifies each product into `VERIFIED_CURRENT`, `RATE_STALE`, or `RATE_UNAVAILABLE` based on `lastVerifiedAt` + `rateValidityWindowDays`.
  - Stale products are flagged cleanly (`isStale: true`, `staleDays`), never presented as fresh quotes, and counted in the Super Admin operational dashboard ("stale or unavailable rate").

### 18. Comparison Engine
- Implemented `compareVerifiedLoanProducts()` in `src/modules/home-loans/eligibility-and-comparison.ts` aligned with **RBI (Digital Lending) Directions, 2025**:
  - Neutral sorting strictly by user-selected objective criterion (`LOWEST_MIN_RATE`, `LOWEST_ILLUSTRATIVE_EMI`, `HIGHEST_MAX_TENURE`, `ALPHABETICAL`).
  - Separates any `isSponsoredPlacement` entries transparently rather than silently distorting ranking.
  - Discloses **unmatched participating lenders** (e.g., city/amount/tenure exclusions with factual reason codes) instead of silently hiding non-matching lenders.
  - Computes illustrative minimum EMI using the reused `calculateDetailedEmi()` engine only when `rateStatus === "VERIFIED_CURRENT"`; products with `RATE_UNAVAILABLE` never show fabricated EMIs.

### 19. Actual Partner Integration Status
- **Production Database (`landspacefinder`):** `0` lending partners and `0` loan products exist in production.
- **Status:** `WAITING FOR BANK PARTNERSHIP` · `WAITING FOR PROVIDER CREDENTIALS` · `INTENTIONALLY LOCKED` · `NOT LIVE`.
- All end-to-end tests used synthetic fixtures (`FIXTURE_MOCK_BANK`, `FIXTURE_HL_PRIME`, `FIXTURE_HL_NO_RATE`) strictly inside the disposable database `landspacefinder_be10_e2e_test`, which was dropped after verification.

---

## SECTION D — APPLICATIONS

### 20. Application Model
**Status:** `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `REQUIRES LEGAL REVIEW` · `INTENTIONALLY LOCKED` · `NOT LIVE`
- Defined `LoanApplicationModel` (`loan_applications`), `LoanApplicationEventModel` (`loan_application_events`), and `LoanPartnerReferralModel` (`loan_partner_referrals`) in `src/models/HomeLoan.ts`.
- Links directly to `applicantUserId` (`User`), optional published `propertyId` (capturing an immutable `propertySnapshot` of title/city/price without exposing private seller contact data), optional `preferredPartnerId` / `preferredProductId`, minimal loan intent inputs, structured `consents[]` ledger, `documentChecklist[]`, `idempotencyKey`, and `status`.

### 21. Intake UI
- Implemented `src/components/home-loans/home-loan-discovery-and-apply.tsx` and gated routes `/home-loans`, `/home-loans/apply`, and `/home-loans/applications/[id]`:
  - All three customer pages enforce `robots: { index: false, follow: false }` and return **`404 Not Found`** when locked (`PUBLIC_LAUNCH_MODE=true`).
  - Collects only minimal preliminary assistance inputs (name, email, mobile phone, city, requested loan amount, preferred tenure, loan purpose, employment type, approximate monthly income, approximate existing EMIs).
  - Explicitly states: *"We NEVER ask for Aadhaar, PAN, internet banking credentials, OTPs, or payment card details on this form."*

### 22. Consent Management
- Enforces **explicit, granular, unbundled borrower consent** aligned with **RBI Digital Lending Directions 2025** & **India DPDP Act 2023**:
  - `LOAN_ASSISTANCE_PROCESSING` (required to submit; explicitly states request is NOT a loan approval or credit check).
  - `PARTNER_SHARING` (optional, unbundled checkbox — single authorized lender referral only; never broadcast to multiple lenders).
  - `APPLICATION_STATUS_UPDATES` (optional transactional updates; explicitly excludes marketing/WhatsApp promotions).
- Records `consentVersion`, exact `consentTextSnapshot`, `grantedAt`, `ipHash` / `userAgent`, and supports live **one-click DPDP consent withdrawal** (`POST /api/home-loans/applications/[id]/consent-withdraw`), which records `withdrawnAt`, appends an audit trail event, and immediately blocks future partner referrals.
- Strict schema validation (`src/validations/home-loans.ts`) rejects pre-bundled WhatsApp/marketing consents or missing explicit processing consent.

### 23. Application Lifecycle
- Implemented strict finite state machine in `src/modules/home-loans/state-machine.ts`:
  - `DRAFT -> SUBMITTED -> INTERNAL_REVIEW -> READY_FOR_PARTNER -> REFERRED_TO_PARTNER -> PARTNER_ACKNOWLEDGED -> ADDITIONAL_INFORMATION_REQUIRED -> CLOSED`.
  - Fabricated lender outcomes (`APPROVED`, `SANCTIONED`, `DISBURSED`, `COMMISSION_EARNED`) are **banned at the schema, state-machine, and UI levels**.
  - Every transition writes an immutable `LoanApplicationEventModel` entry distinguishing applicant-visible messages from internal admin notes.

### 24. Duplicate Prevention
- Enforces idempotency via optional `idempotencyKey` (unique index scoped per applicant) plus a rolling active-application deduplication guard for identical applicant + property + loan amount submissions within the deduplication window, returning existing application references safely instead of creating duplicate lender referrals.

### 25. Application Tracking
- Authenticated applicants view **only their own** applications at `/home-loans/applications/[id]` (`GET /api/home-loans/applications/[id]`), displaying current status badge, assigned partner code, consent withdrawal button, indicative document checklist, and confirmed chronological event history (never leaking internal admin notes or partner webhook internals).

### 26. Document Checklist
- Implemented `generateQualifiedDocumentChecklist()` in `src/modules/home-loans/eligibility-and-comparison.ts`:
  - Dynamically tailored to employment profile (`SALARIED`, `SELF_EMPLOYED_PROFESSIONAL`, `SELF_EMPLOYED_BUSINESS`, `NRI`) and loan purpose (`HOME_PURCHASE`, `BALANCE_TRANSFER`, etc.).
  - Every checklist item carries `uploadAllowed: false`, `status: "NOT_REQUESTED"`, and clear instructions not to upload KYC/financial papers to public uploaders.

### 27. Private Document Storage Status
- **Status:** `NOT LIVE` · `WAITING FOR PROVIDER CREDENTIALS` · `REQUIRES LEGAL REVIEW` · `INTENTIONALLY LOCKED`
- `isPrivateLoanDocumentVaultEnabled()` in `src/modules/home-loans/rollout-gate.ts` is hardcoded to return **`false`**.
- **Zero private financial/KYC documents can be uploaded** to Cloudinary, public S3 buckets, or local `public/uploads/`. Provisioning a dedicated KMS-encrypted private S3 bucket with short-lived pre-signed URLs, virus scanning, DPDP retention/erasure workflows, and InfoSec/legal sign-off is required before enabling document uploads.

---

## SECTION E — PARTNERS

### 28. Partner Referral Engine
**Status:** `IMPLEMENTED DURING BE-10` · `TESTED IN ISOLATION` · `WAITING FOR BANK PARTNERSHIP` · `WAITING FOR PROVIDER CREDENTIALS` · `INTENTIONALLY LOCKED` · `NOT LIVE`
- Implemented `referLoanApplicationToPartner()` (`POST /api/admin/home-loans/applications/[id]/refer`) and `src/modules/home-loans/partner-adapter.ts`.
- Enforces **5 mandatory preconditions** before any referral executes:
  1. Home Loans rollout module unlocked and Super Admin authenticated + CSRF verified.
  2. Partner exists with `partnershipStatus === "ACTIVE_FOR_AUTHORIZED_REFERRALS"`.
  3. Borrower has active, non-withdrawn `PARTNER_SHARING` consent (`withdrawnAt == null`).
  4. Application has not already been referred to the same partner (no duplicate broadcasts).
  5. Configured adapter passes readiness checks (transmits only minimized referral payload — zero PII beyond consented contact/loan intent).

### 29. Real vs. Mock Adapter Distinction
- `LenderPartnerAdapter` cleanly separates:
  - **`TEST_MOCK_ADAPTER`**: Strictly blocked in production (`NODE_ENV === "production"` or `PUBLIC_LAUNCH_MODE === "true"` throws `HomeLoanRolloutLockedError`). Returns explicit `MOCKREF_<PARTNER>_<ID>` references for isolated test verification only.
  - **`BANK_DIRECT_API_ADAPTER` / `AGGREGATOR_API_ADAPTER`**: Fails cleanly with `503` / `WAITING FOR BANK PARTNERSHIP & CREDENTIALS` because no bank API endpoints, mTLS certificates, or signing keys are configured.
  - **`MANUAL_AUTHORIZED_DESK_ADAPTER`**: Only records an authorized internal referral handoff when a partner has signed offline referral agreements and is marked active (never emits external HTTP calls).

### 30. Partner Callback Security
- Implemented `POST /api/webhooks/lenders/[partnerCode]` (`processLenderPartnerCallback`):
  - Requires raw-body **HMAC-SHA256** verification via `X-LSF-Partner-Signature` using constant-time `crypto.timingSafeEqual`.
  - Unsigned or tampered signatures return **`401 Unauthorized`** immediately.
  - Enforces **partner scoping** (`partnerCode` must match the assigned referral's partner — cross-partner spoofed callbacks are rejected with `403`).
  - Deduplicates replays idempotently via `providerEventId` (`outcome: "IGNORED_DUPLICATE"` on replay).
  - Handles out-of-order / regressive callbacks safely without corrupting terminal `CLOSED` applications.

### 31. Partner Assignment
- Super Admin explicitly assigns a single eligible partner per application after reviewing borrower consent. Automatic multi-lender lead broadcasting is prohibited in code and schema.

### 32. Actual Integration Dependencies
- Live partner execution requires:
  1. Executed RBI-compliant LSP / DSA / referral agreements with each Bank or NBFC.
  2. Lender sandbox + production API specifications, mTLS / OAuth credentials, and per-partner HMAC webhook signing secrets.
  3. Legal review of lender-specific Key Facts Statement (KFS) & disclosure copy.
  4. CIMS DLA reporting alignment with each Regulated Entity (RE).

---

## SECTION F — SUPER ADMIN

### 33. Loan Management UI
**Status:** `IMPLEMENTED DURING BE-10` · `REUSED` (`AdminShell`) · `TESTED IN ISOLATION` · `INTENTIONALLY LOCKED` · `NOT LIVE` · `PRODUCTION-READY AFTER APPROVAL`
- Built 5 Super Admin pages reusing `AdminShell`:
  - `/admin/home-loans` (Factual Operations Overview)
  - `/admin/home-loans/partners` (Lending Partner Directory & Status Governance)
  - `/admin/home-loans/products` (Source-Verified Loan Product Drafting, Verification & Publishing)
  - `/admin/home-loans/applications` (Consent-Governed Applications Queue)
  - `/admin/home-loans/applications/[id]` (Application Detail, Consent Verification, Single-Partner Referral & Event Log)
- When locked (`PUBLIC_LAUNCH_MODE=true`), every `/admin/home-loans*` page renders `AdminHomeLoansLocked` (`data-testid="home-loans-rollout-locked-screen"`) and every `/api/admin/home-loans/*` route returns **`403 FEATURE_LOCKED`**.

### 34. Lender Product Management
- Super Admin creates draft products with required HTTPS source URLs, reviews rate provenance, publishes verified products, archives obsolete products, and preserves immutable `versionHistory[]` snapshots on every update.

### 35. Application Access Controls
- All `/api/admin/home-loans/*` endpoints enforce `requireRole(["SUPER_ADMIN"])` + `assertHomeLoansAdminAccess()` + `validateCsrfRequest()` (on mutations) + `enforceRateLimit()`.
- Unauthenticated callers receive `401`; non-Super-Admin authenticated users receive `403`; Super Admin callers in launch mode receive `403 FEATURE_LOCKED`.

### 36. Audit Logging
- Implemented `recordHomeLoanAuditEvent()` in `src/modules/home-loans/audit.ts` writing to `prisma.auditLog`.
- Automatically scrubs sensitive financial and identity keys (`monthlyIncomeInr`, `existingMonthlyEmisInr`, `applicantPhone`, `applicantEmail`, `pan`, `aadhaar`, `otp`, `password`, `signature`, `secret`, `token`) before persisting audit payloads.

### 37. Reporting
- Implemented `getHomeLoansOperationalReport()` (`GET /api/admin/home-loans/reports`) returning strictly factual counts:
  - Total applications submitted, pending internal review, partner referrals sent, partner acknowledged, registered lenders, active referral-eligible lenders, published products, and stale/unavailable-rate products.
  - Explicitly displays: *"Factual operational counts only. Land Space Finder does not underwrite loans, fabricate sanction approvals, or project referral commission revenue."*

---

## SECTION G — SECURITY AND QUALITY

### 38. Privacy Review
- **Strict Data Minimization (`src/validations/home-loans.ts`):** Zod `.strict()` schemas explicitly reject unknown fields and block sensitive identity/credential fields (`aadhaar`, `aadhaarNumber`, `pan`, `panNumber`, `bankPassword`, `netBankingPassword`, `otp`, `creditScore`, `cibilScore`, `cardNumber`, `cvv`, `whatsappMarketingConsent`).
- **Stateless Eligibility:** Zero persistence of personal income/EMI explorations on `POST /api/home-loans/eligibility`.
- **No Guest Applications:** `isGuestLoanApplicationEnabled()` returns `false`, preventing anonymous PII spam and enforcing strict account-bound ownership checks.
- **Zero Public Document Storage:** Private loan document uploads are disabled (`isPrivateLoanDocumentVaultEnabled() === false`).
- **Audit Redaction:** All audit events pass through recursive field redaction before storage.

### 39. Regulatory Research Findings
Researched official Indian regulatory frameworks applicable to digital home-loan facilitation:
1. **Reserve Bank of India (Digital Lending) Directions, 2025 (effective May 2025 / multi-lender aggregation provisions effective November 2025):**
   - **Neutral Multi-Lender Display:** Platforms functioning as Lending Service Providers (LSPs) aggregating multiple Regulated Entities (REs) must present offers fairly without dark patterns, clearly label sponsored placements, and disclose unmatched participating lenders. (Implemented in `compareVerifiedLoanProducts`.)
   - **Mandatory Key Facts Statement (KFS) & APR:** Borrowers must receive an RE-issued KFS detailing all-in APR and fees before loan acceptance. (Enforced via `kfsUrl` and non-quote disclosures.)
   - **Direct RE-to-Borrower Flow:** All loan disbursals and repayments must occur directly between the borrower and the RE's bank account — never through an LSP pool account. (LSF never handles loan disbursals or EMI collections.)
   - **Explicit Granular Consent & Right to Revoke:** Purpose-limited, unbundled consent with auditable revocation. (Implemented in `LoanApplicationModel` & `consent-withdraw` endpoint.)
   - **RE Accountability & CIMS DLA Directory:** Only RE-authorized DLAs/LSPs may facilitate referrals, subject to RE reporting on RBI's CIMS portal. (Gated behind `ACTIVE_FOR_AUTHORIZED_REFERRALS` + `REQUIRES LEGAL REVIEW`.)
2. **Digital Personal Data Protection Act, 2023 (India DPDP Act):**
   - Purpose limitation, data minimization, verifiable explicit consent, effortless consent withdrawal (`POST /api/home-loans/applications/[id]/consent-withdraw`), and retention/erasure readiness prior to live production launch.

### 40. Object-Level Authorization
- Verified in both Vitest (`tests/be10-applications-security-and-callbacks.test.ts`) and live Playwright E2E (`e2e/home-loans-and-locks.spec.ts`):
  - Applicant B attempting `GET /api/home-loans/applications/<ApplicantA_AppId>` receives **`403 Forbidden`**.
  - Applicant B attempting `POST /api/home-loans/applications/<ApplicantA_AppId>/consent-withdraw` receives **`403 Forbidden`**.
  - Unauthenticated requests to applicant or admin endpoints receive **`401 Unauthorized`**.
  - Cross-partner webhook callbacks using another partner's `partnerCode` are rejected with **`403 Forbidden`**.

### 41. Unit Test Results
Executed `npm run deploy:check`:
- **`env:validate`:** `11 passed, 5 warnings, 0 failed`
- **TypeScript (`tsc --noEmit`):** **`0 errors`**
- **ESLint (`eslint src tests --max-warnings=0`):** **`0 errors, 0 warnings`**
- **Vitest (`vitest run`):** **`79 / 79` test files passed · `538 / 538` individual tests passed** (including `18` new cases in `tests/be10-financial-and-catalog.test.ts` and `15` new cases in `tests/be10-applications-security-and-callbacks.test.ts`).

### 42. Integration Test Results
- Verified end-to-end MongoDB persistence, idempotency, state-machine enforcement, consent withdrawal blocking referrals, partner-scoped HMAC callback signature validation, duplicate replay deduplication (`IGNORED_DUPLICATE`), and locked-mode default-deny behavior across isolated database `landspacefinder_be10_e2e_test` (dropped immediately after verification).

### 43. Playwright Results
Executed `e2e/home-loans-and-locks.spec.ts` against BOTH live locked production (`http://localhost:3005`) and isolated unlocked dev (`http://localhost:3006`, disposable DB):
1. **Locked Production Server (`http://localhost:3005`, `PUBLIC_LAUNCH_MODE=true`, Desktop + Mobile):**
   - **`4 passed, 2 skipped, 0 failed`** (`10.4s`)
   - Verified `/resources/emi-calculator` active with `0px` horizontal overflow.
   - Verified `/home-loans`, `/home-loans/apply`, `/home-loans/applications/hlapp_nonexistent` return **`404`**.
   - Verified `/api/home-loans/products`, `/api/home-loans/eligibility`, `/api/webhooks/lenders/ANY_BANK` return **`403`** and `/api/home-loans/applications` + `/api/admin/home-loans/*` return **`401`** anonymously.
   - Verified authenticated Super Admin sees locked screen (`data-testid="home-loans-rollout-locked-screen"`) on all `/admin/home-loans*` pages and **`403 FEATURE_LOCKED`** on all `/api/admin/home-loans/*` APIs.
2. **Isolated Home Loans Mode (`http://localhost:3006`, `MONGODB_DB_NAME=landspacefinder_be10_e2e_test`):**
   - **`1 passed, 2 skipped, 0 failed`** (`60.0s`)
   - Verified Super Admin creates fixture partner (`FIXTURE_MOCK_BANK`, `TEST_MOCK_ADAPTER`), publishes verified product (`8.65%–9.40%`) + unavailable-rate product (`RATE UNAVAILABLE`).
   - Verified Applicant A views catalog, runs stateless eligibility estimator, submits consent-based loan request, and sees `SUBMITTED` + `Uploads Disabled (Private Vault Pending)`.
   - Verified Applicant B cross-account `GET /api/home-loans/applications/[id]` returns **`403`**, and unsigned webhook returns **`401`**.
   - Verified Super Admin refers application via `TEST_MOCK_ADAPTER` (`MOCKREF_FIXTURE_MOCK_BANK_*`), authentic HMAC-SHA256 callback returns `200 PROCESSED -> PARTNER_ACKNOWLEDGED`, replay returns `200 IGNORED_DUPLICATE`, and Applicant A's tracker updates to `PARTNER_ACKNOWLEDGED`.

### 44. Mobile QA
Executed automated 8-viewport responsive layout audit across all **`8` widths** (`320px, 360px, 375px, 390px, 430px, 768px, 1024px, 1440px`) on all **`8` screens** (`Admin Home Loans Overview`, `Admin Lending Partners`, `Admin Loan Products`, `Admin Loan Applications`, `Public EMI Calculator`, `Home Loan Discovery`, `Home Loan Apply`, `Application Tracker`):
- **Total Viewport Checks:** **`64 / 64` PASSED**
- **Horizontal Overflow Failures (`overflowPx > 0`):** **`0`** (`0px` overflow at every single width down to `320px`!).

### 45. Screenshots
Captured **`24` full-page screenshots** across `320px`, `390px`, and `1440px` in `/Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be10-screenshots/` and visually inspected representative desktop & mobile renders (`emi-calculator-1440px.png`, `hl-discovery-1440px.png`, `hl-apply-1440px.png`, `hl-tracker-1440px.png`, `admin-hl-overview-1440px.png`, `hl-discovery-320px.png`):
- Confirmed crisp visual hierarchy, zero clipped text or overlapping controls, clear RBI/non-lender disclosures, honest `RATE UNAVAILABLE` callout, unbundled consent checkboxes, `Uploads Disabled (Private Vault Pending)` badge, `PARTNER_ACKNOWLEDGED` timeline, and preserved `FUTURE & LOCKED (20)` sidebar in `AdminShell`.

### 46. Production Build Results
Executed `npm run build` (`next build` on Next.js `15.5.29`):
- **Result:** **PASS (`Exit Code 0`)** — all routes, server components, API handlers, and static/dynamic pages compiled cleanly with zero errors.
- Production server restarted and confirmed live on `http://localhost:3005` in locked Public Launch Mode (`PUBLIC_LAUNCH_MODE=true`).

### 47. Feature Lock Before/After Matrix & Database Parity Verification
Verified programmatically via read-only inspection (`be10-before-snapshot.json` vs. `be10-after-parity.json` on `2026-11-26T11:58:16.550Z`):

| Verification Dimension | BEFORE BE-10 | AFTER BE-10 | Status |
|---|---|---|---|
| `PUBLIC_LAUNCH_MODE` | `"true"` | `"true"` | **IDENTICAL** |
| `src/modules/features/registry.ts` | Untouched | Untouched | **IDENTICAL** |
| `src/modules/features/service.ts` | Untouched | Untouched | **IDENTICAL** |
| `platform_feature_flags`: `admin_enquiries_and_listing_requests` | `READY_TO_ENABLE` (`2026-11-24T12:08:44.577Z`) | `READY_TO_ENABLE` (`2026-11-24T12:08:44.577Z`) | **IDENTICAL** |
| `platform_feature_flags`: `buyer_dashboard` | `ACTIVE` (`2026-11-25T13:03:27.146Z`) | `ACTIVE` (`2026-11-25T13:03:27.146Z`) | **IDENTICAL** |
| `users` / `organizations` / `properties` / `projects` | `8` / `2` / `8` / `1` | `8` / `2` / `8` / `1` | **IDENTICAL** |
| `enquiries` / `leads` / `cms_assets` / `contact_consent_records` | `5` / `5` / `28` / `0` | `5` / `5` / `28` / `0` | **IDENTICAL** |
| `audit_logs` | `244` | `246` (+2 authentic locked-mode Super Admin E2E logins on port `3005`) | **CLEAN** |
| `lending_partners` / `bank_loan_products` (Production DB) | `0` / `0` | `0` / `0` | **ZERO TEST DATA** |
| `loan_applications` / `loan_application_events` / `loan_partner_referrals` (Production DB) | `0` / `0` / `0` | `0` / `0` / `0` | **ZERO TEST DATA** |
| Disposable Test DB `landspacefinder_be10_e2e_test` | Not present | **Dropped (`disposableTestDbPresent: false`)** | **CLEANED UP** |

---

## SECTION H — RELEASE READINESS

### 48. Implemented Features
- MongoDB Home Loan models (`lending_partners`, `bank_loan_products`, `loan_applications`, `loan_application_events`, `loan_partner_referrals`) with indexes and immutable version/event histories.
- Strict Zod validation & prohibited sensitive-field blocking (`src/validations/home-loans.ts`).
- Stateless Preliminary Eligibility Estimator reusing existing `emi-and-loan-engine.ts`.
- Source-verified Bank/NBFC Partner Catalog, Rate Staleness Evaluator, and RBI 2025 Neutral Comparison Engine.
- Consent-Based Loan Application Intake, Duplicate Prevention, DPDP Consent Withdrawal, Applicant Tracker, and Role-Aware Document Checklists (uploads disabled).
- Partner Referral Engine, Adapter Abstraction (`TEST_MOCK_ADAPTER` strictly non-prod; real adapters fail closed), and Signed HMAC-SHA256 Lender Callback Webhook with replay deduplication.
- Complete Super Admin Home Loans Workspace (`/admin/home-loans*` & `/api/admin/home-loans/*`) with factual operational reporting and redacted audit logging.
- Default-deny Rollout Gate keeping every new surface locked in `PUBLIC_LAUNCH_MODE=true`.

### 49. Tested Features
- **Unit & Security (Vitest):** `79 / 79` files, `538 / 538` tests passed (math precision, LTV/FOIR bounds, rate staleness, fair comparison, sensitive field blocking, state-machine invariants, IDOR denial, consent withdrawal, HMAC verification, duplicate replay handling, production lock enforcement).
- **Playwright E2E (Locked Production):** `4 / 4` active Desktop & Mobile checks passed on `http://localhost:3005`.
- **Playwright E2E (Isolated End-to-End Flow):** Full Admin -> Applicant A -> Applicant B IDOR -> Referral -> Signed Callback -> Replay -> Tracker update journey passed on disposable DB.
- **Visual & Responsive QA:** `64 / 64` viewport checks (`320px`–`1440px`) passed with `0px` overflow across `24` captured screenshots.

### 50. Missing Credentials
- Live Bank / NBFC API credentials (OAuth2 / API keys / mTLS client certificates).
- Production per-partner HMAC webhook signing secrets (`LSF_LENDER_WEBHOOK_SECRET_<PARTNER_CODE>`).
- Dedicated KMS-encrypted private S3 document vault bucket & IAM credentials (for future loan document uploads).
- Authorized Credit Bureau API credentials (if soft credit bureau checks are ever added in a future phase).

### 51. Missing Bank Agreements
- Written RBI-compliant Lending Service Provider (LSP) / Digital Lending Referral Agreements with participating Indian Banks and HFCs/NBFCs.
- Written trademark & brand-logo licensing permissions (`logoRightsVerified: true`) per lending partner.
- Lender-provided official rate feeds / Key Facts Statement (KFS) URLs and SLA schedules.

### 52. Legal / Compliance Dependencies
- Formal legal counsel review of borrower consent notices, privacy policy updates, and DPDP Act 2023 retention/erasure timelines.
- Verification of Regulated Entity (RE) CIMS DLA listing compliance under **RBI (Digital Lending) Directions, 2025**.
- InfoSec audit of future encrypted private document vault prior to flipping `isPrivateLoanDocumentVaultEnabled()`.
- Confirmation of grievance redressal officer details displayed on future live Home Loan pages.

### 53. Features Still Locked
All locked features remain **100% LOCKED** without modification:
- Home Loans Discovery, Application Intake, Applicant Tracking, Partner Webhooks, and Super Admin Home Loans Workspace (`BE-10`)
- Monetization, Subscriptions, Razorpay Billing & Ads (`BE-09`)
- Broker, Agency & Builder CRM Portals (`BE-08`)
- Buyer / Tenant / Owner Dashboards (`BE-07`, respecting existing untouched DB flags)
- Enquiries & Leads, Categories & Filters, India Locations Admin, Blog/Guides/FAQs, SEO & Performance, AI, WhatsApp, and Voice Calling

### 54. Production Activation Requirements
Do **NOT** enable Home Loans in production until ALL of the following gates are signed off:
1. Executed lending partner agreements & brand logo rights on file for each partner to be published.
2. Source-verified interest rate schedules (`lastVerifiedAt` within validity window) and official KFS URLs entered by Super Admin.
3. Production lender API credentials and per-partner HMAC webhook secrets configured in Vercel/environment vault (never `TEST_MOCK_ADAPTER`).
4. Legal & compliance approval of borrower consent copy, disclosures, DPDP data-erasure process, and RBI 2025 RE/LSP governance.
5. Explicit rollout gate approval & controlled enablement via feature governance (keeping private document uploads disabled until an encrypted private vault passes InfoSec review).

### 55. BE-11 Readiness
- **Status:** **READY FOR BE-11 OF 14**
- Codebase builds cleanly (`0` TypeScript errors, `0` ESLint errors/warnings, `538 / 538` Vitest tests green, `next build` green), live locked server on `http://localhost:3005` is healthy, MongoDB `landspacefinder` has exact feature-lock parity and `0` leaked test records, and all reusable financial, auth, audit, and rollout-gate foundations are cleanly structured for subsequent phases.

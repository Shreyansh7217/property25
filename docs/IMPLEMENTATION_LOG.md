# Property25 — Implementation Log (`IMPLEMENTATION_LOG.md`)

## 2026-12-08 — Complete Broker and Self Owner listing-form verification

Audited the shared nine-step form, field resolvers, role routes, media, draft saving, payment routing and moderation submission for both listing roles. Fixed owner batch-storage isolation, surfaced server errors without replacing them with generic network messages, and kept pricing/amenity requirements in their corresponding steps. Added base-schema validation for entered values on each relevant step.

Extracted a shared browser/server field resolver (`src/lib/property/listing-field-values.ts`) for BHK, AREA/SQFT, furnishing, parking, possession and rent/sale values. Edited core values now replace stale draft attributes. Required specification validation and server persistence use the same conversion.

Expanded the isolated browser smoke to traverse all nine steps in both dashboards, confirm successful saved versions through the real API, upload/retrieve a private local image, submit a broker property using an explicitly seeded captured-payment fixture, and submit an owner property with a reusable entitlement. Occupied/revoked owner entitlements now block submission and show a manage-property/support action rather than another payment prompt. Both reach PENDING_MODERATION; no real charge or SMS is performed. Real Razorpay/SMS/Cloudinary/S3 provider acceptance remains subject to the configuration documented in the master report. Final checks: 671 tests passed, 3 legacy Atlas checks skipped, zero failures; TypeScript, ESLint, production build and isolated browser smoke passed. Evidence: `audit-reports/property25-listing-payments/full-form-verification.json`.

## 2026-12-08 — Broker listing category and step validation fixes

Repaired missing canonical listing purposes, categories, subtypes and their relationship records using `npm run db:repair:taxonomy`. Existing identifiers, configured visibility and property references are retained. The local database previously contained only incomplete category/type records, so the public taxonomy service correctly returned no eligible choices.

The posting wizard now requires explicit category/subtype selection, clears incompatible selections when purpose/category changes, validates required dynamic specifications, and prevents forward jumps through both Next controls and step headings. Final submission rechecks previous steps; draft saving remains supported. A live browser regression covers real category/subtype switching and blocked skipping of incomplete steps (`scripts/listing-payments/wizard-browser.ts`). Production build, lint and type checks passed; existing posting UI tests were updated to make their selections explicitly.

## 2026-12-08 — Broker access approved by default

The user replaced the manual broker-approval policy with automatic approval. New password/Google Broker registrations receive active BROKER access; existing eligible brokers can be upgraded through the audited `db:approve-brokers -- --apply` command and eligible login/onboarding. Profile edits retain broker access. The configured database had one eligible existing broker, which was upgraded. Explicit administrative holds, Owner conflicts, email/phone verification, listing fees, and property moderation remain enforced. Automatic approval does not grant a public RERA verification timestamp.

## 2026-12-08 — Property25 master account and listing implementation

Implemented the supplied master prompt on the existing MongoDB/Mongoose application: explicit Broker/Self Owner registration, current-role redirects and header, broker application/approval/session fixes, reusable ₹100 owner entitlement with atomic allocation/release, protected property media and exact locations, provider-backed phone verification, stable potential leads and authorized admin activity management. Existing dashboards, role history, enquiries, payment systems and published records are retained.

The additive setup has been applied to the configured local database. Razorpay/SMS credentials and real external-provider acceptance remain outstanding; no real charge or SMS was sent. See [the full implementation report](reviews/PROPERTY25_MASTER_IMPLEMENTATION_REPORT.md) for all 22 requested report items, evidence, limitations and deployment instructions.

- **2026-11-21**:
  1. Completed Super Admin Feature Lock / Unlock Management System (`/admin/settings/features`, `src/modules/features/registry.ts`, `src/modules/features/service.ts`, `src/components/admin/admin-shell.tsx`, `src/components/admin/feature-management-console.tsx`).
  2. Completed full database migration from PostgreSQL + Prisma to **MongoDB Atlas + Mongoose ODM** (`src/lib/db/mongodb.ts`, `src/models/`, `src/lib/db/mongoose-adapter.ts`, `src/lib/db/types.ts`, `scripts/migration/`).
  3. Exported, transformed, imported, validated, and reconciled **2,632 records across 95 models** (`2,688` foreign references verified, `0` mismatches, `0` failed records).
  4. Verified full production build (`next build`) and all 40 Vitest test suites + live E2E suites with PostgreSQL stopped.

## 2026-12-08 — Property25 broker paid listings

The requested PostgreSQL design was adapted to MongoDB/Mongoose with the user's explicit approval. This extends the existing Next.js 15.5 App Router backend; no Express server or additional backend was introduced. The initial audit was read-only and its findings and implementation checklist were presented before development.

The broker workspace now connects its navigation, overview, property inventory, existing persisted posting wizard, private ownership documents, listing batches, checkout, payment history, and moderation submission. Existing enquiries, analytics, notifications, profile, verification, support, session cookies, sign-out, and agency ownership checks are reused. Buyer and seller dashboards were not redesigned.

### Audit findings and resolutions

- Runtime persistence is MongoDB/Mongoose. Older PostgreSQL/Prisma documentation and CI configuration were stale. CI now uses MongoDB and the additive listing setup command.
- The `prisma` export is a Mongoose compatibility client, not Prisma ORM. Its callback transaction implementation now uses a real MongoDB session, transaction-local collection caches, and cache invalidation after commit/abort. Its existing array form remains a parallel read-query facility; use callback transactions for writes.
- Existing broker property management, nine-step posting, verified media uploads, private preview, role checks, agency assignments, and admin moderation were extended rather than rebuilt. Ownership documents are held separately from public property attributes and participate in media reference tracking.
- The previous billing engine handles plan purchases. Per-property listing payment records are separate; the shared Razorpay webhook dispatches signed listing events before legacy plan processing. Existing broker/launch guards still apply. No simulator is used by listing checkout.
- Existing submission paths accepted broker submissions without a fee and could publish directly under platform policy. They now require a captured listing allocation and always enter `PENDING_MODERATION`. Paid corrections/resubmissions reuse the allocation. Payment never changes property verification.
- An older Atlas test automatically loaded `.env`. It now requires explicitly selected `TEST_ATLAS_MIGRATION_URI` and `TEST_ATLAS_MIGRATION_DB` fixture settings. New payment tests use a disposable local replica set.
- iCloud duplicate generated build types were discovered during final validation. `tsconfig.check.json` checks source, tests, and scripts; `tsconfig.build.json` isolates production route types from development/smoke build artifacts.

### API and database changes

New APIs: `GET /api/listing-pricing`; `POST /api/listing-batches`; `GET/PATCH /api/listing-batches/:id`; `POST /api/payments/create-order`; `POST /api/payments/verify`; `GET /api/payments/history`; `GET/POST /api/payments/:id` (POST reconciles provider status); `POST /api/payments/:id/submit`; `GET /api/payments/:id/receipt`; `GET /api/broker/properties`; `GET/PATCH /api/broker/properties/:id/documentation`; `GET /api/broker/properties/:id/listing-entitlement`; `GET/PATCH /api/admin/listing-pricing`; `POST /api/admin/listing-payments/reconcile`.

Existing `/api/account/properties` creation, editing, status actions, broker overview/analytics/leads/profile APIs, media endpoints, and admin moderation remain the authoritative equivalents of the requested property/dashboard endpoints. Batch PATCH handles adding/removing properties; duplicate add/remove endpoints were not introduced. `POST /api/payments/create-order` accepts a saved batch ID and resolves its property IDs on the server. Amounts and payment statuses are never accepted from the browser.

New collections: `listing_batches`, `listing_payment_orders`, `listing_payments`, `listing_payment_items`, `listing_submissions`, `listing_pricing_config`, `listing_webhook_events`, `listing_documentation`. Order IDs, payment IDs, batch allocations, property allocations, and webhook event IDs have appropriate unique indexes. MongoDB does not supply SQL foreign keys: role, ownership, asset, and property references are checked in domain services, with native transactions and unique constraints protecting financial writes. All monetary amounts are integer paise; tax uses integer basis-point arithmetic.

The additive migration was applied to the configured database. Default pricing is 2500 paise per property, at most five properties, INR, and zero additional tax. Existing records were not deleted or renamed. Admin pricing changes are available at `/admin/settings/listing-pricing`; existing orders retain their original price/tax snapshot.

Checkout uses the official Razorpay Node SDK and Standard Checkout. Verification checks checkout HMAC, actual provider payment capture, paid order, matching order ID, amount, currency, merchant key ID, and refunds. Successful verified callbacks attempt moderation submission. Raw signed webhooks independently reconcile payments if the browser closes. Failed submission preserves captured payment and supports retry from transaction details. Provider order creation timeouts remain locked for reconciliation, preventing blind duplicate charges; an administrator can attach a provider order only after its receipt, amount, currency, and local-order metadata are checked.

A payment acknowledgement download is available only for captured transactions. It is explicitly not a tax invoice. Refunds revoke unused allocations; consumed submissions and historical financial records remain available for review.

### Setup and manual acceptance

1. In each target environment run `npm ci`, then `npm run db:setup:listing-payments` with the environment configured. The local configured database has already received this additive setup. MongoDB transactions require Atlas or a replica set.
2. Keep broker access under the existing Feature Management controls. Set `PUBLIC_LAUNCH_MODE=false` and `NEXT_PUBLIC_PUBLIC_LAUNCH_MODE=false` for the broker release, and enable `broker_agency_dashboard` if explicitly locked. Use an active, verified broker account.
3. Configure server-only `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`; start with test keys and `RAZORPAY_MODE=test`. Never place secrets in NEXT_PUBLIC variables or commit `.env`.
4. In the Razorpay dashboard configure automatic payment capture and a publicly reachable HTTPS webhook at `/api/webhooks/razorpay` for `payment.captured`, `payment.failed`, `order.paid`, and `refund.processed`, using the matching webhook secret. The required checkout/frame/network CSP origins are configured in `next.config.ts`.
5. Publish the business's refund policy at `/refund-policy` and review `/terms-and-conditions`. Confirm the tax disclosure in the admin pricing screen; no GST rate or refund entitlement has been assumed.
6. Log in as a broker, create and save drafts, add them to a batch, and review checkout at `/dashboard/broker/listing-checkout`. Check one through five listings at ₹25/₹50/₹75/₹100/₹125 when taxes remain zero. A sixth selection must require another batch.
7. Complete real Razorpay test-mode payments after credentials are configured. Check captured/paid provider status, transaction history, Pending Approval, and admin-controlled publication. Also test failure/retry, duplicate webhooks, invalid signatures, delayed events, browser closure, and submission recovery. A browser-closed payment can be reconciled and submitted from its payment detail screen without paying again.
8. For a provider creation timeout, locate the matching receipt in Razorpay and use the admin reconciliation API with `localOrderId` and `razorpayOrderId`; never create a substitute charge without reconciling the original attempt.

Per the user's instruction, real merchant test-mode verification and production activation are deferred until credentials are supplied. No test payments or live charges were made. This is an implemented integration with automated gateway fixtures, not a claim of live payment acceptance.

### Validation and artifacts

- Full regression run: 628 passed, 3 legacy Atlas fixture checks skipped, zero failures.
- Final focused listing suite: 50 passed, zero failures; pricing rules, replica-set transactions, captured verification, duplicate processing, payment failure/recovery, and private document authorization/reference retention. See `audit-reports/property25-listing-payments/implementation.json` for final counts.
- Browser smoke: authenticated inventory, saved batch, sixth-selection rejection, server-calculated ₹125, desktop/mobile layout with no horizontal overflow, missing-credential refusal, and unauthorized API denial. Screenshots are in `audit-reports/property25-listing-payments/` and contain only disposable test fixtures.
- Commands: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:listing-payments`, `npm run test:broker-browser`, `npm run build`.

### Rollback and recovery

Set `PROPERTY25_LISTING_PAYMENTS_PAUSED=true` to stop new orders while preserving verification and reconciliation for existing orders. Do not drop payment collections, remove allocations, erase webhook events, or replace ambiguous provider orders. Keep the settlement/webhook implementation running until outstanding orders are reconciled. Retain the database and financial history when rolling back UI changes. Never revert to a release that drops the captured-payment submission guard while broker posting remains enabled. Pricing rollback changes only future orders; historical orders retain their snapshots. There is intentionally no destructive down-migration.


### Broker state selector repair — 8 December 2026

The local state endpoint returned an empty list because the configured MongoDB had no state or district data. Ran the existing bundled LGD import after a dry-run: 28 states, 8 union territories, 790 districts and 5,055 cities/towns. The importer preserved existing references and verified all five existing property references without broken links.

The shared Broker/Owner posting wizard now shows state loading and failure messages. Changing state clears the previous district, city, locality and PIN; changing district clears the previous city/locality/PIN, and choosing a city replaces its PIN. This prevents stale selections crossing state boundaries.

Live authenticated browser verification passed for all 36 state/UT choices, state-dependent districts, district-scoped city results and clearing city/district after a state change. Existing category/subtype and step validation checks also passed. Focused location/posting regression tests: 14 passed across three files. Evidence: `audit-reports/property25-listing-payments/state-selector-fix.json`.


### Blank Broker and Self Owner form submission testing — 8 December 2026

Reproduced the reported filling/submission failure by starting with a blank form against the actual local taxonomy and location configuration, copied read-only into a disposable MongoDB replica set. The prior smoke test began with prefilled drafts and did not expose UUID taxonomy identifiers rejected by the CUID-only posting schema.

Fixed posting identifiers to accept existing CUID and UUID records while retaining server reference and ownership validation. Locality results no longer silently select an area or replace an explicitly selected locality/manual area during search. Removed the duplicate dynamic BHK control, retaining the core Bedrooms/BHK input; zero bedrooms now maps to the canonical 1 RK / Studio value. Associated the private address label with its textarea.

The new repeatable command `npm run test:forms:browser` fills all nine stages from blank, checks required-category and invalid-price gates, uploads a real local image, saves a draft, reopens the edit route, traverses the form again, submits with isolated financial fixtures and verifies the saved purpose, price, bedrooms (where applicable) and Pending Moderation state directly in MongoDB. Five flows passed: Broker apartment sale, Broker apartment rental, Broker office lease, Self Owner apartment sale and Self Owner residential plot sale. Browser runtime errors were also checked. This covers representative category and purpose branches, not every possible subtype combination.

No external payment, SMS or public publication occurred. Test users/properties/financial records lived only in the disposable database, which was removed after testing; uploaded fixture files were removed as well. Screenshots and the per-property results are in `audit-reports/property25-listing-payments/blank-form-verification.json` and adjacent `*-blank-form-submitted.png` files.

Full regression: 674 passed, 3 pre-existing migration fixture checks skipped. Regression coverage includes mixed identifier formats, malformed ID rejection, Studio BHK conversion and preserving manual locality input while filtering.

Final checks for this form repair: typecheck, lint, production build and whitespace checks passed. Local app health endpoint also returned HTTP 200 after the changes.


### 30-day listing periods and paid renewals — 8 December 2026

User policy replaces the reusable Owner entitlement and five-property maximum. Brokers pay ₹25 per new listing with a minimum of five per initial payment (₹125 minimum), and ₹49 per property to renew. Self Owners pay ₹99 for a new property and ₹149 for renewal. Every grant is exactly 30 elapsed days from publication; edits and reapproval do not reset expiry. Early renewal preserves unused days, adding 30 days from the existing deadline; late renewal starts from capture. No automatic recurring charge was added. Saved batches may contain fewer than five drafts, but checkout and the server refuse an initial Broker payment until the minimum is met. Renewals can be purchased individually. New listings and renewals use separate batches; an operational ceiling of 100 properties protects request/transaction size.

`listing_periods` stores each order/property grant, its activation and expiry and the preceding deadline. Initial captured payments create READY periods; moderation activation writes property.expiresAt atomically. Existing public query/detail guards exclude expired properties without waiting for a scheduler. Renewal capture extends approved properties atomically; corrected/rejected properties keep a READY period and still require submission/moderation. Unique renewal-cycle keys, transactional capture processing and unique period grants prevent duplicate charges/extensions from racing checkouts or repeated callbacks. Refunds revoke grants and restore the preceding deadline when the refunded period is still the latest deadline. Financial order snapshots and property history are preserved.

Dashboard expiry dates, expired badges/filtering, renewal links, checkout minimum/amount, payment detail periods, registration descriptions, public pricing and admin pricing controls now use the new policy. Owner allocation remains a one-property concurrency guard, not reusable payment credit. Admin publication also checks payment for Broker listing accounts.

Deployment: run `npm run db:setup:listing-payments` for collections/indexes/pricing and legacy period conversion. To review conversion independently use `npm run db:migrate:listing-periods` (dry-run) and `npm run db:migrate:listing-periods -- --apply`. Existing captured, published listings receive deadlines based on their original publication; moderation-pending listings start on approval. Historical prices are never changed. Local dry-run/apply found zero captured legacy listings requiring conversion; pricing config was updated. No live payments or external SMS were sent.

Five blank-form browser flows verified initial checkout (including a six-property Broker batch), publication deadlines and individual ₹49/₹149 renewal checkout. The broader browser smoke also passed the updated ₹99 Owner flow and existing authentication/privacy checks. Merchant test-mode verification remains deferred until Razorpay credentials are configured, per the user's earlier instruction.

Final policy validation: 684 tests passed, 3 existing migration checks skipped; five blank-form/renewal browser flows and broader browser smoke passed. Typecheck, lint, production build and whitespace checks passed. Local server restarted at http://localhost:3000; health and pricing pages returned HTTP 200 and pricing HTML contained all four current rates. Evidence: `audit-reports/property25-listing-payments/blank-form-verification.json` and adjacent renewal-checkout screenshots.


### Explicit Viewer and Lister choices on Login and Register

Both public auth forms now start with a two-column Property Viewer / Property Lister selector. Neither context is silently selected on a general auth page. Deep links preserve explicit selection between Login and Register. Viewer registration uses the existing Buyer account type and hides listing/business fields. Lister registration presents only Broker and Self Owner, with their current listing prices. The redundant Broker Login link was removed from the unified login form.

Password and Google flows carry the explicit intent. Public Viewer registration requires both BUYER and VIEWER, so old implicit Buyer registration remains rejected. Viewer accounts cannot use Lister login to grant themselves listing access. Existing listing accounts can sign into their existing Buyer context without changing the account type or losing listing permissions. Session hydration now respects the authorized active role stored in the session, retaining administrative precedence. Normal Lister sign-in continues to choose the existing account's Broker/Owner workspace. Protected property return paths and phone gates remain intact.

Also corrected optional blank business phone submission: empty values are omitted instead of causing phone validation to reject Viewer or Lister registration. Mobile browser checks validated actual Viewer, Broker and Owner request payloads against the server schema and verified side-by-side choices with no horizontal overflow at 390px. Requests were intercepted; no real account or verification email was created by the browser check. Isolated database tests exercised real password and Google Viewer creation, listing-access refusal and existing Broker Viewer context. Evidence: `audit-reports/property25-auth-audience/verification.json` and adjacent mobile screenshots.

Final Viewer/Lister validation: 691 tests passed, 3 existing migration fixtures skipped; mobile auth payload/layout browser checks and broader authentication/privacy/payment smoke passed. Typecheck, lint, production build and whitespace checks passed. Both local Login and Register returned HTTP 200.


### Viewer-only browsing and mandatory mobile at sign-in

Removed the Buyer dashboard from Viewer navigation and sign-in destinations. Verified Viewers return directly to `/properties` or the requested property/search page. Unverified Viewers go to phone completion first. Legacy `/dashboard/buyer` links redirect, and the dashboard layout redirects Viewer sessions before rendering dashboard navigation. The public account menu now shows Browse properties and public Help/Support, without Dashboard/Profile links. Internal Buyer roles and historical data remain intact.

Viewer email/password login now includes a required mobile input. Google sign-in uses the same mobile input (registration already requires it) and refuses to start without a number. Password and Google services also require it server-side, normalize it, reject a mismatch against the account's linked number, and preserve existing verification for an unchanged number. A number collected from Google is not automatically marked verified. A compare-and-set update avoids overwriting a phone/verification that changed during concurrent sign-ins. New Google Viewer creation without a phone is refused before creating the user.

Phone completion keeps the existing OTP verification and protected media/location checks. Its former dashboard shortcut now returns to property browsing. Twilio SMS credentials remain absent in this local environment; real OTP delivery requires provider configuration. Verification has not been bypassed, and no real SMS was sent during testing.

Mobile browser validation checked Viewer phone input, blocking Google before phone entry, a schema-valid password login request containing the phone and `/properties` return path, and registration for all three account types. Isolated database tests checked mandatory Google phone collection, mismatch refusal, preservation of an already verified phone, and direct property destinations after verification.

Final Viewer browsing/phone validation: 696 tests passed, 3 pre-existing migration checks skipped. Mobile browser checks, typecheck, lint, production build and whitespace checks passed. Real OTP delivery remains pending SMS provider configuration.


### Brevo transactional SMS selected for Viewer OTPs

Switched the configured local SMS provider to BREVO. `BREVO_API_KEY` and the approved `BREVO_SMS_SENDER` are required; optional `BREVO_SMS_TEMPLATE_ID` sends template parameters `OTP` and `EXPIRY_MINUTES`. Twilio Verify remains available only when explicitly selected, including handling legacy challenges during transition. Missing Brevo credentials never trigger a fallback or development bypass.

Brevo sends transactional SMS via POST https://api.brevo.com/v3/transactionalSMS/send with api-key authentication. The app generates a cryptographically random six-digit OTP, stores only an AUTH_SECRET-keyed HMAC bound to user/phone/challenge, and compares hashes in constant time. Brevo acceptance is not phone verification: the user must supply the correct code. Existing ten-minute expiry, five attempts, one-minute resend spacing, account/number rate limits, atomic one-use consumption and duplicate phone ownership checks remain in force. Challenge reservation before provider calls prevents concurrent duplicate sends. Failed/ambiguous sends invalidate the hash and do not expose provider bodies or OTP values. No OTPs are returned or logged.

`npm run setup:sms` prompts privately for the API key in the user's own terminal and for the approved sender/template. It validates API access with a read-only GET https://api.brevo.com/v3/account (redirects refused), then atomically saves .env with permissions 600 while preserving unrelated settings. `npm run check:sms` performs the same validation without writing or sending SMS. Production/staging example env files include the Brevo settings. Sender approval, SMS credits and actual destination delivery must still be checked in the user's Brevo account.

No Brevo credentials were present locally. Provider selection and integration are configured, but real SMS activation remains dependent on the user entering their own key and sender through the secure setup command. Do not paste secrets into chat. Source references: https://developers.brevo.com/docs/transactional-sms-endpoints and https://developers.brevo.com/reference/get-account.

Final Brevo verification: 703 regression tests passed, 3 pre-existing migration checks skipped; 3 secure-setup Python tests passed. Typecheck, lint, production build and whitespace checks passed. Local server restarted to load the updated challenge schema. `npm run check:sms` correctly reports the missing Brevo API key; real SMS activation has not been claimed. Evidence: `audit-reports/property25-auth-audience/brevo-sms-verification.json`.

Brevo credential validation attempt: the supplied key was tested with a read-only GET /v3/account and rejected with HTTP 401 Unauthorized. No credential was written to configuration and no SMS was sent. A valid API key and approved sender remain required via the secure local setup command. No credential values were recorded in documentation or audit artifacts.

The user explicitly requested retaining the supplied Brevo key. It is now saved in the ignored local .env (mode 600), with sender Property25 as supplied by the user. A detailed, sanitized check identified the HTTP 401 cause as Brevo IP-access restrictions; Brevo reports caller IP 103.245.170.53. The user must authorize that IP in their Brevo Security settings. No SMS was sent. The local check command now distinguishes this restriction and shows the allowed caller IP without exposing the provider body or key.

After the user authorized the caller IP in Brevo, `npm run check:sms` passed and GET /v3/account returned HTTP 200. The saved key and Property25 sender are configured; the local health endpoint returned HTTP 200. SMS credits were not present in the account plan response, so credit availability and real OTP delivery remain unverified. No SMS was sent by the agent.

OTP non-delivery investigation: the local phone/send endpoint returned HTTP 200 and stored Brevo acceptance IDs. Subsequent read-only SMS events queries showed both IDs rejected (8693317633732260 and 7353008855789393), with no reason/description field provided. The account response contains only a free 300-sendLimit plan and no SMS plan/credit balance. This is not evidence of a verified SMS balance or sender approval. No new messages were sent during diagnosis. Updated phone completion copy from "code sent" to "code requested" so asynchronous acceptance is not presented as confirmed sending/delivery. The user must confirm SMS activation/credits and the Property25 sender approval in Brevo, or obtain the missing rejection reason from Brevo support.


### Mobile OTP removed for Property Viewers

The latest user instruction removes the mobile-OTP requirement for Viewer browsing. A valid mobile number remains mandatory at password/Google sign-in; account/email authentication remains in force. Shared access checks now allow an active, authenticated Viewer with a valid saved number to read property details, original media and coordinates without phoneVerifiedAt. Guests and missing-number accounts remain restricted. Admin, listing-account and suspension rules remain unchanged.

Viewer sessions return directly to property/search pages. Legacy phone-completion links immediately redirect when a Viewer already has a number; otherwise they display a mobile-only form with Save & view properties. Its authenticated, rate-limited endpoint saves the number without sending an SMS or marking it verified. Duplicate phone ownership remains checked, and changing a number clears any prior verification rather than fabricating it. Other account contexts keep their existing verification form. Login help, detail/location access banners and the privacy supplement now describe the Viewer policy accurately.

Integration tests exercise unverified Viewer access through details/media/map APIs, blocked guests and missing-number users, authenticated phone saving without provider requests, suspended accounts, and unchanged Owner verification requirements. No Brevo SMS was requested by the new Viewer flow.

Final Viewer no-OTP validation: 706 regression tests passed, 3 pre-existing migration checks skipped; all 21 account-destination cases passed. Mobile auth browser payload/layout checks passed. Typecheck, lint, production build and whitespace checks passed; local health returned HTTP 200. Existing signed-in Viewers with a saved number can refresh their former phone-completion page to continue directly to properties.

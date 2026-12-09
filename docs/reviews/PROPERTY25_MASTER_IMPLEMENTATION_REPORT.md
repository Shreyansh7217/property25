# Property25 — Master Implementation Report

Date: 8 December 2026, India Standard Time.  
Scope: implementation of the supplied Property25 master prompt in the existing repository. This supersedes the earlier proposed change plan.

**Status:** application changes implemented, with automated and isolated browser validation. Real Razorpay, SMS delivery and external-provider acceptance require the configuration described below. No live charge or SMS was performed. The later user instruction enables default broker approval; the existing local broker account was upgraded with an audited policy migration.

## 1. Summary of changes

Login and registration now begin with two side-by-side choices: **Property Viewer** and **Property Lister**. Viewers explicitly create a free account for property browsing. The existing Buyer role is retained internally for permissions, but its dashboard is hidden. Viewer login requires a mobile number, including Google login; Viewers do not need mobile OTP verification before browsing protected property content. Listers choose **Broker** or **Self Owner** during registration. Existing Tenant, Builder and administrative functionality remains in place. Broker accounts now receive access automatically, existing eligible broker accounts are upgraded, sessions reflect the role, and one central resolver controls account destinations.

Self Owner uses the existing owner workspace and listing-payment system: ₹99 per new property for 30 days, with renewal at ₹149. One unexpired active or pending property is allowed at a time. Brokers pay ₹25 each for at least five new properties per initial transaction, with renewals at ₹49 per property.

Public property previews remain available. Full galleries, original media and precise property locations require authentication and a valid saved mobile for Viewer sessions. Other account contexts retain their existing phone-verification rules. User-based potential leads and property activity are available to authorized administrators without sending visitor contacts to advertisers.

## 2. Existing files modified

The main changes are grouped here; paths are relative to the repository root. Earlier uncommitted branding and broker-payment changes were preserved.

`audit-reports/property25-listing-payments/workspace-change-inventory.json` provides the complete current changed-file inventory. It explicitly includes pre-existing session work; it is not an assertion that every listed change was introduced by this master prompt.

| Area | Files |
|---|---|
| Account rules | `src/validations/auth.ts`, `src/modules/auth/identity-service.ts`, `account-service.ts`, `src/lib/auth/session.ts` |
| Approval | `src/modules/auth/broker-onboarding.ts`, `src/modules/admin/users-service.ts`, `src/modules/agency/service.ts` |
| Login and header | `src/components/auth/auth-flow-form.tsx`, `auth-screen.tsx`, `src/app/api/auth/{login,firebase-google,register}/route.ts`, `src/app/dashboard/{page,layout}.tsx`, `src/components/layout/site-header.tsx`, `src/components/navigation/responsive-navigation.tsx`, `src/components/dashboard/dashboard-frame.tsx` |
| Owner and posting | `src/modules/owner/service.ts`, `src/app/dashboard/owner/page.tsx`, `src/modules/properties/posting-service.ts`, `admin-service.ts`, property posting wizard and entitlement checks |
| Listing payments | `src/modules/listing-payments/{models,service,http,owner-entitlement}.ts`, shared checkout, payment history and detail components |
| Property privacy | `src/modules/properties/{service,detail-service}.ts`, `src/modules/compare/service.ts`, property detail DTO, gallery/location/contact components, `src/lib/property/media-storage.ts`, `src/modules/media/{access-policy,providers}.ts`, legacy media file route |
| Activity | `src/app/api/enquiries/route.ts`, `src/app/api/account/saved-properties/route.ts`, public/dashboard layouts |
| Public pages | Public pricing, Post Property, dynamic privacy-policy supplement, website seed copy, advertiser registration callout |
| Operations | `.env.example`, `next.config.ts`, `package.json`, additive listing setup, browser smoke, regression tests and implementation log |
| Fresh authorization | `src/lib/db/mongoose-adapter.ts`: authorization models bypass the cross-request collection cache; transaction-local snapshots are retained |

## 3. Files and routes added

- `src/modules/auth/destination.ts`: shared destination resolver and conflict detector.
- `src/modules/accounts/{models,phone,leads}.ts`: provider-backed verification, stable potential-lead identity and activity.
- `src/modules/property-access/service.ts`: redaction, authorized coordinates and authenticated media delivery.
- `src/modules/listing-payments/owner-entitlement.ts`: atomic allocation, release and replacement behavior.
- Public `/broker/status`, `/complete-profile`, `/account/access-review`, `/account/restricted` pages; pending-status refresh and phone form components.
- Owner `/listing-checkout`, `/payments`, `/payments/:id`, `/payment-success`, `/payment-failed` routes under `/dashboard/owner`.
- `POST /api/account/phone/send`, `POST /api/account/phone/verify`, `POST /api/account/activity`, `POST /api/account/property-locations`.
- `GET /api/property-media/:id`, `GET /api/property-assets/:id`, legacy protected file endpoint and `src/middleware.ts`.
- `POST /api/listing-batches/:id/submit-owner`, `GET /api/account/properties/:id/listing-entitlement`.
- `/admin/leads/captured`, `GET /api/admin/prospects`, `GET/PATCH /api/admin/prospects/:id`, lead workspace and property payment-history panel.
- Account menu, owner entitlement panel, map access hook, `scripts/listing-payments/readiness.ts`, master account-policy tests, expanded database/browser tests.

## 4. Existing modules reused

Next.js App Router pages and API handlers, MongoDB/Mongoose, the existing compatibility database client, database sessions and HTTP-only cookies, Firebase identity verification, role assignments, BusinessVerification, admin approval, the owner and broker dashboards, property taxonomy and posting wizard, property history/moderation, media providers, enquiry/consent/notification modules, feature flags, Razorpay SDK and the existing signed webhook are retained.

No PostgreSQL migration, separate backend, second authentication system or new payment gateway was introduced. Existing plan-purchase billing remains available to authorized accounts; it was not repurposed as the owner entitlement.

## 5. Broker approval defect and evidence

The earlier registration path could leave broker verification at `NOT_SUBMITTED`; the administrator queue reviews submitted applications. Pending brokers also held a valid Buyer role while waiting for approval, and stale active-role values could send them to the Buyer workspace. Login was additionally coupled to the public-registration feature gate.

The configured database inspection found **zero business-verification applications**, transaction-capable MongoDB, and active broker/owner/registration feature controls. There was no submitted application in that inspected state for an administrator to approve. This does not prove every historical user complaint had the same cause.

The subsequent instruction, **“All brokers should be approved by default,”** supersedes the original manual-approval requirement. Password and Google Broker registrations now create an active BROKER assignment and an automatically approved access record. Password users still verify their email before signing in; Google users can go directly to the broker dashboard and complete business-profile details there.

Existing pending/incomplete brokers are activated through `npm run db:approve-brokers -- --apply`, on eligible broker login, or through onboarding. The existing local broker account was upgraded successfully. Activation is transactional and idempotent, updates existing sessions, and records a system audit entry with the policy source. Profile edits no longer revoke ordinary broker access. Builder verification remains unchanged.

Explicit rejected/suspended accounts, revoked access and conflicting Self Owner identities remain restricted. Automatic access approval does not assert independent RERA/document verification; public verification timestamps are not granted by the policy. Admin tools and their history remain available for authorized reviews.

## 6. Authentication and redirect fixes

Password login, Firebase Google login, signed-in auth screens, the dashboard index and header destinations share the central resolver.

Authorization-sensitive database models no longer use the adapter's 2.5-second cross-request cache. This makes cross-process approval, phone verification and revocation visible on the next authorization read. A regression test applies a native database change outside the adapter and checks both verification and revocation immediately.

| Account state | Destination |
|---|---|
| Property Viewer | `/properties` when a valid mobile is saved; otherwise collect the number at `/complete-profile?next=%2Fproperties` without OTP. No Viewer/Buyer dashboard is shown |
| Approved Broker using Lister login | `/dashboard/broker` |
| Legacy pending Broker | Automatically activated on migration or eligible login, then `/dashboard/broker` |
| Broker with an explicit administrative hold | `/broker/status` or restricted/support flow |
| New Google Broker with incomplete business details | `/dashboard/broker`; profile details can be completed there |
| Self Owner | `/dashboard/owner` |
| Existing Buyer/Tenant/Builder | Existing matching workspace |
| Administrative role | `/admin` |
| Conflicting listing identities | `/account/access-review` |
| Restricted account | Access denied; restricted/support destination where a resolved account state is available |
| Return to a protected property without verified phone | `/complete-profile?next=...` |

Suspended accounts do not obtain normal authenticated access. External redirects are rejected. Broker Login also redirects an existing signed-in user correctly.

New Google users must explicitly choose Property Viewer or Property Lister (Broker/Self Owner) and accept account terms. Viewer accounts use the existing Buyer role; no implicit Buyer fallback is permitted. Existing linked accounts retain their user ID, account type and history even if a different registration intent is submitted. Email verification, business verification, phone verification and property approval remain separate.

## 7. Self Owner entitlement

The original owner dashboard is retained. Its visible navigation is Overview, My Property, Enquiries, Payment, Profile and Help/Support. Additional owner routes remain available under their existing permissions. The entitlement panel shows payment availability and the current property's actual status; existing overview/history components show drafts and historical listings. Normal listing accounts do not display an unnecessary workspace switcher.

`owner_listing_entitlements` holds one record keyed by owner ID, original order/payment references, amount, status and current property. `owner_entitlement_events` records allocations and releases. Unique indexes and real MongoDB transactions prevent two simultaneous claims or duplicate entitlements.

- New draft saves do not allocate a slot.
- `ACTIVE`, `UNDER_OFFER`, `PAUSED` and `PENDING_MODERATION` block a second property.
- Rejection, changes requested, sold, rented or archived releases the slot after the successful transition.
- Edits and reapproval preserve the current deadline. Another property requires its own ₹99 listing payment; the same property renews at ₹149.
- Sale and rent use existing taxonomy, including commercial `LEASE` as a rental purpose. Residential and commercial categories remain supported.
- Capture grants a property-specific period awaiting publication. Approval starts exactly 30 days; expired properties are hidden automatically by the public visibility predicate. Manual paid renewal is required.
- Ownership checks apply before checkout and submission. Admin publication also checks the owner's slot.

Property, moderation and payment records are retained. Archiving is the existing manual-removal equivalent. Conflicting legacy roles are blocked for authorized review rather than removed or converted automatically.

## 8. Razorpay changes

Owner orders extend the existing listing order/item/payment collections with `accountType: OWNER` and a unique owner purchase key. The server quotes 9900 paise for a new Owner listing and 14900 paise for renewal, one property per payment. Brokers pay 2500 paise per new property (minimum five) and 4900 paise per renewal (minimum one). The operational batch ceiling is 100 properties. Existing tax configuration is disclosed before payment; the inspected configuration has zero additional tax.

The existing integration validates checkout signatures, raw webhook HMAC, actual captured payment, paid gateway order, matching amount/currency/order/merchant key and refunds. Callback/webhook processing is idempotent. Payment history, reconciliation, failed-payment recovery and acknowledgements are reused. A property-specific paid period allows correction/resubmission without another charge until expiry; the old reusable account entitlement no longer funds new properties. `listing_periods` retains each order/property grant and its publication deadline. Renewal orders retain their own amount snapshots and unique reservation keys.

Payment does not approve a broker or publish a property. Refunds revoke entitlement availability for review; rejection does not automatically trigger a refund. Ambiguous order creation remains locked for reconciliation instead of blindly charging again.

**Real Razorpay acceptance has not been performed.** Automated tests use a gateway fixture against a real disposable MongoDB replica set.

## 9. Phone verification

The selected provider is **Brevo transactional SMS**, using `SMS_PROVIDER=BREVO`, server-only `BREVO_API_KEY`, and an approved `BREVO_SMS_SENDER`. Optional `BREVO_SMS_TEMPLATE_ID` uses `OTP` and `EXPIRY_MINUTES` parameters. Run `npm run setup:sms` locally to enter and validate credentials privately; `npm run check:sms` rechecks without sending SMS. The existing strong `AUTH_SECRET` keys OTP hashes. Twilio Verify remains an explicit legacy provider only, with no automatic fallback.

Phone numbers are normalized with country codes. Verification calls the provider on the server; a pending request never marks a phone verified. Only provider-approved checks update the existing user and lead. Duplicate phone-account policy remains enforced.

Brevo challenges contain a keyed OTP hash, provider message/reference ID, phone, send status, expiry and attempt count—no plaintext OTP value. Codes are not returned or logged. Expiry is ten minutes, resend spacing one minute, at most five sends/hour per account and number, and five attempts/challenge with an additional verification rate limit. Expired challenge records have a TTL index. Profile completion retains the authenticated session; exiting it leaves property restrictions active.

Missing provider configuration returns a useful unavailable response. There is no production test code or success bypass.

## 10. Google profile completion

Existing Firebase token verification is reused. Available name and email are prefilled. An account without a verified phone is sent through profile completion when returning to protected property content; server checks also block direct media/location access. Verified numbers are not requested again.

Normal dashboard access remains possible while phone verification is incomplete; this allows listing onboarding to continue. It does not unlock protected browsing content. Existing email/password users follow the same protected-content rules.

Google identity-to-account behavior is tested at the service level. A real Google popup/consent round trip still requires provider-console acceptance testing. Firebase authentication origins are included in the CSP configuration.

## 11. Photo and exact-location restrictions

Guest and unverified detail responses contain no full gallery URLs, private address, precise coordinates, sub-locality/PIN details or sensitive dynamic address/contact fields. Basic title, price, category, purpose, specifications and general city/locality remain visible. Search and comparison summaries use generic category previews rather than actual property photos.

Authorized detail responses use authenticated media proxy paths. Exact address and coordinates are delivered only after server access checks. The protected map endpoint restores search/comparison map discovery for verified accounts; it returns only publicly active, non-expired listings with eligible owner/organization status. Verified detail maps display the recorded location.

Return-to-property paths survive login and required profile completion. Property responses use private/no-store delivery to avoid shared personalized caches. Authorized administrative access is preserved.

## 12. Protected media and APIs

Original gallery files are delivered as bytes after authorization, with private/no-store headers and no provider URL redirect. New property uploads use private visibility. Cloudinary authenticated originals are retrieved with a short-lived server-signed download request; S3 uses authenticated server-side GetObject through the existing SigV4 adapter. Local private storage remains supported. Private ownership/verification documents retain their separate review permission flow.

Legacy `/images/properties/*` URLs are rewritten to authorization-aware delivery and checked against linked property media. The Next.js optimizer is blocked for protected property image paths; galleries use unoptimized authenticated delivery. Uploaders and authorized managers retain management access to their own media.

The inspected database contained five legacy static property-media entries, **zero external media entries without assets**, and **zero assets requiring private migration**. All five static entries are covered by the middleware path. Other deployments must run the audit: hiding an already-public Cloudinary/S3 URL cannot revoke an old CDN URL or third-party copy. Such deployments need provider-side access migration/invalidation before claiming historical media privacy.

Cloudinary/S3 live upload/download acceptance was not performed; the browser proof uses actual local legacy-image delivery in a disposable environment.

## 13. Automatic potential leads

`user_prospects` is keyed by the existing User ID. Registration, login, restored authenticated public/dashboard visits, phone verification and property interactions upsert the same potential lead. Available name, email, account classification, provider, registration/login dates and verified phone are used. Missing contact information is not invented; an unverified phone is excluded from the lead.

Lead status starts `NEW`. Login or viewing does not mark someone qualified or converted. Existing enquiry CRM and contact-consent records remain separate. No dummy enquiry is created to capture a potential lead.

## 14. Property activity

`user_interest_events` records property open, photos served, exact location delivered, saved property, enquiry initiation/submission and explicit search filters. Property/search details can provide genuine category, purpose, city and asking-price signals. Repeat events are deduplicated per user/event/property or search in a 15-minute window.

Submitted-enquiry and saved-property signals come from successful existing server actions. The public activity endpoint accepts only search and enquiry-initiation events; clients cannot mark an enquiry submitted through analytics. Existing real enquiry IDs/history remain authoritative. No unrelated device fingerprint is added.

## 15. Admin lead management

`/admin/leads/captured` complements the existing `/admin/leads` enquiry CRM. Authorized staff can search names, emails and verified phones; filter registration dates, viewed property, searched city/purpose and status; inspect activity, viewed properties, registration/last login and enquiry history; edit qualification and internal notes; assign eligible internal staff; and export the current filtered page as CSV.

Read permissions use `admin:view_users`; edits use `admin:manage_users`. Assignment validates active internal staff roles. Export is available only within the authorized workspace and escapes spreadsheet formula prefixes. Mutation audit records are retained. Public or advertiser roles cannot read the lead APIs.

Property admin views also show original payment references and owner entitlement history for replacements.

## 16. Privacy and contact sharing

Registration, phone completion and the privacy-policy supplement explain verification and account/property activity. Existing terms acceptance is preserved, including new Google registrations. Existing marketing preference defaults remain opted out; phone verification does not alter them.

Property views do not send phone/email details or advertiser notifications. Contacts are shared through existing disclosed enquiries or explicitly authorized workflows. Account/profile, communication preferences, sessions and support controls remain available. This implementation is not a certification of legal compliance or a replacement for approved business privacy text.

## 17. Website visibility and UX

Signed-out navigation offers registration and sign-in. Signed-in navigation uses current account name/initials with Dashboard, Profile, Help and Sign Out on desktop and mobile. Public pricing explains the two listing products; Post Property and advertiser callouts use Broker/Self Owner terminology. Builder registration calls to action in default editorial copy now point existing builders to sign-in.

The broker navigation and dashboard structure are retained. Owner navigation is simplified through visibility, while underlying owner notifications/settings/rentals and existing Buyer/Tenant/Builder features remain. Feature flags and launch controls are preserved. Existing-account login no longer depends on the new-registration flag.

Existing administrator-authored CMS records were not overwritten. Custom published wording should be checked in the existing CMS during release review.

## 18. Tests and evidence

Final automated counts and command results are recorded in `audit-reports/property25-listing-payments/master-implementation.json`.

**Master-prompt regression result: 667 passed, 3 skipped, zero failures.** The later default broker-approval change has its own validation evidence in `audit-reports/property25-listing-payments/broker-auto-approval.json`. The focused database/account run passed 58 checks, including 41 database integration checks and 17 account-policy checks. The final expanded browser smoke passed after fixing the authorization-cache issue.

Coverage includes central redirects, exact public choices, Google intent/account linking, real broker application approval/session updates, rejection and application reuse, OTP approval/failure/expiry/attempt and duplicate-phone controls, lead identity/privacy, restricted DTO/media/map delivery, owner slot concurrency and release/replacement, matching ₹100 capture, broker pricing/signatures/webhooks/refunds and existing feature regressions.

The isolated Playwright smoke exercises actual password login and immediate account display, broker inventory and minimum-5 listing payment, Viewer/Lister registration choices, pending Broker Login routing, owner ₹99 checkout and property-specific 30-day payment, mobile navigation, guest HTML/API/static/media/optimizer denial, profile return path, verified property/gallery/location access and unauthorized admin lead access. Disposable financial and phone fixtures are explicitly test data; they do not represent provider-approved real payments or SMS.

Screenshots:

- `audit-reports/property25-listing-payments/checkout-desktop.png`
- `audit-reports/property25-listing-payments/checkout-mobile.png`
- `audit-reports/property25-listing-payments/owner-checkout-mobile.png`
- `audit-reports/property25-listing-payments/verified-property-mobile.png`

## 19. Technical verification

Required commands: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:broker-browser`, `npm run audit:property25`, and `npm run db:setup:listing-payments`. Final results are in the evidence JSON. Three opt-in legacy Atlas migration checks remain skipped without dedicated test-database configuration; they are not application failures.

| Check | Final result |
|---|---|
| TypeScript | Passed |
| ESLint, zero warnings | Passed |
| Production build | Passed |
| Regression suite | 667 passed, 3 skipped |
| Isolated Playwright browser smoke | Passed |
| Additive setup and read-only readiness audit | Passed; real Razorpay/SMS credentials absent |
| Running local app | `/register` and `/pricing`: HTTP 200; anonymous original property image: HTTP 401 |

The production build, development server and browser fixture use separate output directories, preserving local development assets during build verification.

## 20. Unresolved defects and limits

No known failing defect remains in the validated application paths at report completion. This is not a claim that every historical module has received a new manual end-to-end test.

Not performed: a live Google identity round trip, real SMS delivery, real Razorpay capture/webhook delivery, or live Cloudinary/S3 media acceptance. These remain external acceptance work. Historical role conflicts require authorized review; no automated conversion or destructive migration was added. None were found in the configured database audit.

## 21. External configuration and acceptance

1. **Razorpay:** configure server-only `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Begin with test keys and the existing test-mode settings. Configure automatic capture and a reachable HTTPS `/api/webhooks/razorpay` for `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`. Localhost needs a tunnel for provider delivery. Check success, failure/retry, duplicate delivery, browser closure and refund behavior against real test-mode records.
2. **Phone:** run `npm run setup:sms` to configure the Brevo API key and approved SMS sender; enable transactional SMS and ensure SMS credits/country access in the Brevo account. Perform a real sent/approved/expired/incorrect-code acceptance check. No secrets belong in browser variables or chat.
3. **Google:** retain the existing `NEXT_PUBLIC_FIREBASE_*` configuration, enable Google sign-in and authorize the actual local/staging/production hosts in Firebase. Check the matching server project/token-verification settings. Verify new Broker/Owner and existing-account flows with a real Google account.
4. **Media:** retain the configured Cloudinary credentials or existing S3 configuration. Test private upload, anonymous provider-URL denial and authorized proxy delivery before production. For S3, the bucket/CDN must enforce private object access; the application cannot override a public bucket policy.
5. **Email and operations:** use the existing verified email-delivery provider, real administrator review, approved business policies and disclosed tax settings. No new merchant approval or compliance status has been assumed.

Provider references: [Brevo transactional SMS](https://developers.brevo.com/docs/transactional-sms-endpoints), [Brevo account validation](https://developers.brevo.com/reference/get-account), [Twilio Verify](https://www.twilio.com/docs/verify/api/verification), [verification checks](https://www.twilio.com/docs/verify/api/verification-check), [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [Firebase authorized-domain troubleshooting](https://firebase.google.com/docs/auth/faq-and-troubleshooting), [Cloudinary access controls](https://cloudinary.com/documentation/control_access_to_media), [AWS GetObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html).

## 22. Database and deployment steps

The additive setup was applied to the configured local database. It created/initialized owner entitlement, challenge, prospect/activity indexes and the owner pricing record. It did not remove users, properties, roles, enquiries or historical payments.

For each other environment:

```sh
npm ci
npm run audit:property25
npm run db:setup:listing-payments
npm run db:approve-brokers -- --apply
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

Use MongoDB Atlas, a replica set or a supported sharded cluster; the setup verifies transaction support. Do not run migration/seed/reset scripts as a substitute for this additive setup. The data model uses the existing internal `OWNER` role.

Set `PUBLIC_LAUNCH_MODE=false` and `NEXT_PUBLIC_PUBLIC_LAUNCH_MODE=false` for this release. Use existing Feature Management to enable `public_account_registration`, `broker_agency_dashboard` and `owner_dashboard` in the intended environment. Broker access is approved automatically by the confirmed account policy; listing payment and moderation still apply. Restart the server after schema or environment changes; Mongoose models can otherwise remain cached in a long-running development process.

Run the audit before exposing a different database. Resolve reported role conflicts through authorized administrative review. Migrate/invalidate genuinely public historical provider files if the audit identifies them; preserve asset/property references and history. The currently inspected database requires no such external-file migration.

For payment recovery, retain original order references and use the existing reconciliation endpoint. `PROPERTY25_LISTING_PAYMENTS_PAUSED=true` pauses new orders while settlement/reconciliation remains available. Do not drop entitlement/payment collections or restore a release that permits unpaid publishing. There is no destructive down-migration.

Local development: `npm run dev`, then `/register`, `/pricing`, `/broker/login`, `/dashboard`, `/admin/verifications` and `/admin/leads/captured` as permitted by the signed-in account.


## Latest listing-period validation (8 December 2026)

684 tests passed, 3 existing migration fixtures skipped. Five blank listing/submission/publication/renewal checkout browser flows and the broader authentication/privacy/payment smoke passed. Typecheck, lint and production build passed. The local server is running with the new schemas and pricing. See `docs/IMPLEMENTATION_LOG.md` for policy and deployment/migration details. Real merchant Razorpay acceptance remains deferred pending credentials; tests used isolated financial fixtures.

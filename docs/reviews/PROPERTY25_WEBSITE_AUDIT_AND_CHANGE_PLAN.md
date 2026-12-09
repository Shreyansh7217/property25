# Property25 — Website Audit and Proposed Change Plan

> Historical audit. The subsequent master prompt authorized implementation and confirmed the reusable ₹100 entitlement. See [the implementation report](PROPERTY25_MASTER_IMPLEMENTATION_REPORT.md) for the current behavior, validation and setup requirements. The original audit below is retained for context.

Date: 8 December 2026  
Status: Review document; implementation awaits your consolidated instructions.

## 1. Your requested direction

Property25 should have two public account choices:

| Account | Purpose | Listing price | Listing allowance |
|---|---|---:|---|
| Broker | Manage client property listings | ₹25 per property under the existing broker model | Up to five properties per payment transaction |
| Self Owner | Sell their own property | ₹100 for one property listing | One own-property listing; detailed lifetime/replacement policy needs your decision |

“Self Owner” describes an individual listing their own property. It is not limited to a residential property category unless you choose that restriction. Buyer, tenant and builder should not appear as public registration choices. Existing accounts and records must be retained during this change.

The immediate problems you reported are broker approval failing, login leading to a buyer workspace, and the signed-in account not appearing correctly at the top. The goal is one understandable journey from registration to dashboard, listing, payment and approval.

**No application code, account roles, pricing or database records were changed for this audit. The ₹100 Self Owner model is a proposal, not an implemented feature.**

## 2. Audit scope and evidence limits

Reviewed the current Next.js application structure and the source paths for authentication, registration, session resolution, dashboard routing, broker onboarding, administrator approval, property posting, existing owner dashboards, media, paid listings, feature controls and deployment. This report also incorporates the previously observed local UI and the buyer-dashboard screenshot you provided.

This is a source and workflow audit. It does not claim that every page was manually exercised, that the reported approval failure was reproduced with your administrator account, or that live Razorpay payments were tested. There is no basis yet to say every payment, media or SEO page is broken. Those areas have specific acceptance checks below.

## 3. Current architecture: retain the working foundation

- Next.js 15.5 App Router supplies both pages and Node.js API handlers. A second backend is unnecessary.
- Runtime persistence is MongoDB/Mongoose, retained with your earlier approval. Some historical documents still describe PostgreSQL; those references need cleanup.
- Authentication uses database sessions and HTTP-only cookies. Server role checks must stay in place.
- Existing broker and owner property-management functionality can be reused.
- Property creation, media storage, private preview, moderation and status transitions already exist.
- Broker listing payments use the new listing collections and official Razorpay SDK. Real merchant acceptance testing remains deferred because you requested code and setup instructions first.
- Existing platform feature flags and public-launch mode can independently hide dashboards and block access.

Recommendation: simplify the account and navigation layers, extend the existing owner dashboard, and generalize the listing payment policy. Preserve the existing backend, sessions, inventory and financial records.

## 4. Findings: confirmed versus still requiring diagnosis

| ID | Finding | Evidence / current behavior | Priority |
|---|---|---|---|
| A01 | Registration offers too many account types | `auth-flow-form.tsx` lists Buyer, Tenant, Owner, Broker and Builder. Its default is Buyer. | Critical |
| A02 | Business registration initially has buyer access | `identity-service.ts` gives broker registrations an active Buyer role while business approval is pending. Login can therefore land in Buyer. | Critical |
| A03 | Login routing is fragmented | Password login, Google login, AuthScreen and dashboard index apply separate routing decisions. | Critical |
| A04 | Registration availability affects login destination | `auth-screen.tsx` uses the registration feature state to choose `/admin` versus `/dashboard`, including already signed-in visitors. These are separate concerns. | Critical |
| A05 | Pending brokers lack a coherent landing experience | A business-profile account can be sent into a broker route before having posting permissions; different broker pages apply different eligibility checks. | Critical |
| A06 | Approval backend exists | Admin verification updates the verification record, role assignment and User.roles, and sends a notification. A missing approval implementation is not the established diagnosis. | Critical investigation |
| A07 | Approval does not explicitly select the broker role in existing sessions | Session resolution rereads roles but preserves an existing valid activeRole. A Buyer session can remain active as Buyer after approval. | High |
| A08 | Self Owner payment policy does not exist | Current paid-listing authorization is broker/agency based; ₹25 pricing and five-property batches are not the requested Self Owner model. | Critical |
| A09 | Owner dashboard already exists | Existing owner pages cover properties, enquiries, profile, notifications and settings. They should be simplified for Self Owner rather than rebuilt. | High |
| A10 | Header behavior needs authenticated-browser verification | Your screenshot showed a dashboard without a clear persistent public account entry at the top. Header rendering, session props, mobile behavior and login revalidation need tracing. | High investigation |
| A11 | Terminology and journeys are inconsistent | “Buyer”, “Owner”, “Self”, “Broker”, account verification and business approval describe different concepts but appear mixed in the experience. | High |
| A12 | Paid flow needs business-policy completion | Self Owner allowance, duration, replacements, rejected-listing payment treatment and refund terms are not yet defined. | Decision required |

### Broker approval: exact investigation checklist

The existing service in `src/modules/admin/users-service.ts` allows only authorized verification reviewers to approve a pending request. It intentionally rejects self-review and non-pending requests. The approval API is `PUT /api/admin/verifications/:id` and expects a validated decision.

Before changing the approval policy, reproduce one failed attempt and inspect:

1. Whether a BusinessVerification request exists and is `PENDING_REVIEW`.
2. Whether the administrator has `admin:review_business_verifications`.
3. Whether the administrator is trying to approve their own request; this is deliberately blocked.
4. The actual request, response status, validation error and displayed UI message.
5. Whether the MongoDB deployment supports transactions and all approval writes commit together.
6. Whether BusinessVerification becomes VERIFIED, RoleAssignment becomes ACTIVE and User.roles includes BROKER.
7. Whether an existing session still has Buyer selected after successful approval.
8. Whether feature flags or public-launch mode still block the dashboard after the role has been granted.

Do not mark an account verified merely to hide a routing problem. Show useful errors to the administrator, and show the broker their actual application status.

## 5. Proposed registration: two clear cards

Page title: **Create your Property25 account**.

| Card | User-facing description | Next step |
|---|---|---|
| I am a Broker | List and manage properties for clients. ₹25 per listing. | Broker registration |
| I want to sell my own property | List one property you own. Listing fee ₹100. | Self Owner registration |

Use equal-size cards, one primary Continue button and an existing-account Sign in link. Remove Buyer, Tenant and Builder from this public selector without deleting their historical database records.

Initial registration fields: name, email, mobile, password and required terms consent. Keep business details and property details for the next relevant screen. Preserve the chosen account type through email verification, Google sign-in and subsequent login.

Do not collect the listing fee just to create an account. Collect it after the user can review a saved property and the server has validated eligibility.

## 6. Proposed login and top account navigation

Use one shared authentication system and one primary Sign in page. Keep the separate Broker Login URL as a clearly labeled entry into the same system, rather than another account database or a different password.

### Destination rules

| Account state | Destination after login |
|---|---|
| Approved Broker | Broker dashboard |
| Broker application incomplete | Complete broker profile |
| Broker pending review | Broker dashboard with a visible approval-status panel |
| Broker rejected | Broker dashboard with feedback and Correct & Resubmit |
| Self Owner | Self Owner dashboard |
| Existing Buyer-only account | Choose Broker or Self Owner once; retain saved properties and account history |
| Administrator | Admin console |
| Suspended account | Clear restricted-access page with support information |

A pending broker may view onboarding and application progress, and save drafts if you approve that policy. Paid checkout and submission must remain consistent with the approved permission policy. Do not redirect a pending broker to a Buyer dashboard.

### “Login के बाद ऊपर आना चाहिए”

This can mean the account name should appear in the header and/or the user should land directly in their dashboard. The proposed solution covers both:

- Signed out: Sign in and Register in the header.
- Signed in: account name/avatar and a clear Dashboard button.
- Account menu: My Dashboard, Profile, Help and Sign out.
- Header state updates immediately after password or Google login and clears after sign-out.
- Desktop and mobile expose the same account actions.
- A logged-in user revisiting Sign in goes to their correct dashboard.
- Use one server-side destination resolver across password login, Google login, AuthScreen and dashboard routing.

## 7. Broker dashboard and approval experience

Keep the broker workspace already built: overview, properties, add property, pending approvals, views, enquiries, analytics, profile, verification, notifications, payment history, settings and support.

Simplify it for first-time users:

1. Show a clear application status: Incomplete, Under review, Approved, Changes needed or Suspended.
2. Show exactly one next action: Complete profile, Wait for review, Correct details or Add property.
3. Use “Email confirmed” for email status and “Broker approved” for business status. Avoid an ambiguous “Verified” badge.
4. Show property and payment status separately.
5. Reuse the same captured allocation for corrected listings under the existing resubmission policy.
6. Keep advanced agency/team tools out of the default individual-broker navigation unless relevant.

### Admin changes

Provide a clear pending broker queue with applicant details, submission date, private documents where authorized, and Approve / Request changes / Reject actions. Show success or a useful failure reason immediately. Update all required role records atomically. Refresh broker access and notify the applicant after approval; do not leave them silently using Buyer navigation.

“Request changes” is a proposed improvement and needs a deliberate state/schema mapping; it should not be represented as already implemented.

## 8. Self Owner dashboard: ₹100 for one own property

Suggested public name: **Self Owner**. Reuse the existing internal OWNER role rather than creating a duplicate SELLER/SELF identity system. A friendly URL such as `/dashboard/self` can route to the simplified owner workspace.

### Navigation

Overview · My Property · Enquiries · Payment · Profile · Help.

### Overview

Show one main property card, its current status, actual views and enquiries, payment status and one next-action button. Before a property exists, show “List your property — ₹100” and a short explanation of the process. Do not show empty agency tables, bulk checkout or team management.

### Submission flow

Register → confirm contact → open Self Owner dashboard → add property → save draft → preview → pay ₹100 → confirm capture on the server → submit for admin approval → publish after approval.

Suggested property form groups:

1. Property and sale details.
2. Location and address.
3. Price, area and specifications.
4. Photos and amenities.
5. Ownership details and private documents.
6. Preview, payment and submission.

Use plain labels, progress indication, visible draft saving and contextual validation. Retain category-specific fields only when applicable. Never lose a saved draft after a payment failure.

### Backend rules

- Server authorizes OWNER account and ownership of the selected property.
- Checkout quantity is exactly one; default price is 10000 paise in INR.
- Server enforces the allowance across tabs, devices and concurrent requests.
- Do not enforce the one-property rule only by hiding an Add button.
- No broker batch or ₹25 tariff for Self Owner checkout.
- Prevent a duplicate charge for the same paid submission.
- Keep payment capture, broker/owner identity verification and property moderation separate.
- Keep supporting documents private and track media references.
- Apply configurable taxes only when explicitly configured and disclosed.

## 9. Pricing, payment and policy design

| Item | Broker | Self Owner |
|---|---|---|
| Server tariff | 2500 paise per property | 10000 paise for one own property |
| Checkout quantity | 1–5 | Exactly 1 |
| Bulk interface | Available | Hidden and rejected by backend |
| Gateway | Razorpay | Reuse Razorpay integration |
| Payment verification | Captured payment + paid order + matching amount/currency | Same checks |
| Publication | Admin controlled | Admin controlled |

Generalize the listing pricing configuration to an account-specific product policy. Store product type, account type, price, quantity limit, allowance policy and tax disclosure in each order snapshot. Price changes must affect future orders only.

The current broker collections can be extended; do not build a separate payment backend. Add owner-aware authorization, fee configuration, history and recovery while preserving existing financial records. Define the historical-order compatibility path before changing schemas.

### Decisions still needed

1. Does “one property” mean one active listing, one paid submission, or one property for the account's lifetime?
2. Is ₹100 a one-time fee for that listing, and what is its validity period?
3. Can an owner replace the property after it is sold or archived?
4. Are rent/lease and commercial own properties included, or only sale listings?
5. Can a person have both Broker and Self Owner access? If so, should they choose a workspace at login?
6. Should broker approval be manual, automatic after contact verification, or required only before checkout/publication?
7. Which documents are mandatory, if any? Do not silently require RERA for every person or property type.
8. What happens to the fee when a listing is rejected? Define correction, refund and support rules.
9. Is the displayed price inclusive of any applicable configured tax?

These points should be decided together. Until then, do not invent renewal charges, discounts, automatic refunds, a listing duration or a lifetime ban on additional property listings.

## 10. Whole-website change inventory

| Website area | Proposed change |
|---|---|
| Homepage and header | Clear Broker / Self Owner entry points; working signed-in name and Dashboard action |
| Register Now | Exactly two account cards with plain descriptions and prices |
| General login | Account-aware routing; remove automatic Buyer fallback for listing users |
| Broker login | Same authentication, correct broker destination and useful pending/rejected state |
| Google login | Preserve selected account intent; never silently reset broker/self intent to Buyer |
| Email verification | Return to the correct onboarding/dashboard with one visible next step |
| Broker onboarding | Existing-account conversion, saved application, progress and resubmission |
| Broker approvals | Diagnose reported failure; improve admin feedback, role synchronization and session refresh |
| Self Owner workspace | Simplify existing owner dashboard; one property and ₹100 checkout |
| Add property | Account-aware form, saved drafts, simple labels, preview and consistent validation |
| Public Post Property | Clarify Self Owner versus Broker paths and distinguish assisted enquiries from paid listing submission |
| Listing checkout | Account-specific server tariff, correct quantity, explicit taxes and policies |
| Payment history | Clear paid/pending/failed/refunded states; retry and reconciliation actions |
| Enquiries | Actual listing-scoped enquiries; simple owner inbox and appropriate broker tools |
| Notifications | Application decisions, payment confirmation, listing review and enquiries with useful links |
| Profile/settings | Plain contact/security settings; account type and business approval status visible |
| Public property pages | Consistent advertiser type, moderation status and contact flow; no false verification claims |
| Search and category pages | Verify published-only inventory, empty states, mobile filters and accurate listing links |
| Pricing/marketing pages | Explain ₹25 Broker and ₹100 Self Owner plans consistently; remove conflicting legacy copy |
| Legal/support | Publish applicable terms/refund information; give users transaction/application references |
| Admin property moderation | Review paid owner and broker submissions without treating payment as ownership verification |
| Feature management | Keep intended user routes enabled without accidentally exposing unrelated modules |
| SEO and metadata | Keep private account/payment pages noindex; verify public canonical URLs, branding and sitemap |
| Mobile responsiveness | Test header/menu, forms, images, checkout summary and touch targets |
| Deployment/docs | Align MongoDB instructions, environment configuration and launch flags |

Search, public listing pages, SEO and mobile behavior need representative browser checks before deciding whether code changes are necessary. Their inclusion in this inventory is not a claim of a demonstrated defect.

## 11. Technical implementation map

| Concern | Current source / proposed change point |
|---|---|
| Registration choices and shared form | `src/components/auth/auth-flow-form.tsx` |
| Auth page routing | `src/components/auth/auth-screen.tsx` |
| Password and Google session creation | `src/modules/auth/identity-service.ts` |
| Auth APIs | `src/app/api/auth/login/route.ts`, `src/app/api/auth/firebase-google/route.ts` |
| Session role resolution | `src/lib/auth/session.ts` |
| Dashboard destination | `src/app/dashboard/page.tsx` |
| Header and account state | `src/components/layout/site-header.tsx` and the child account/menu components |
| Broker application | `src/modules/auth/broker-onboarding.ts`, `/api/account/broker-application` |
| Business approval | `src/modules/admin/users-service.ts`, `/api/admin/verifications/:id` |
| Existing owner dashboard | `src/app/dashboard/owner`, `src/modules/owner` |
| Broker workspace | `src/app/dashboard/broker`, `src/modules/broker` |
| Property submission | `src/modules/properties/posting-service.ts` |
| Account-specific pricing/payment policy | `src/modules/listing-payments` |
| Launch restrictions | `src/lib/config/launch-mode.ts`, `src/modules/features` |

Proposed database changes: extend pricing policy and order snapshots; add the agreed owner allowance/entitlement fields and appropriate unique/partial indexes; retain existing user IDs, sessions, listings, allocations and audit history. Exact indexes depend on whether one property means one active listing or one lifetime entitlement.

Existing users must receive a non-destructive migration: map their existing listing identity where possible and ask ambiguous Buyer-only accounts to choose their intended listing workspace. Do not automatically mark everyone as a broker, delete saved properties or silently change approved business identities.

## 12. Recommended implementation order

| Phase | Deliverable | Completion evidence |
|---|---|---|
| 1 | Reproduce broker approval and header/login failures | Actual failing request/state transitions documented |
| 2 | Central account-aware login destination and header state | Password/Google/already-signed-in flows reach correct workspace |
| 3 | Two-choice registration and pending broker dashboard | No public Buyer/Tenant/Builder selector; no Buyer fallback for pending brokers |
| 4 | Reliable admin approval and role/session update | Existing session and new login both gain correct broker access |
| 5 | Simplified Self Owner dashboard and property workflow | Owner creates/saves/previews their own property |
| 6 | ₹100 account-specific checkout and one-property enforcement | Server price and concurrent allowance tests pass |
| 7 | Consistent copy, public entry points, policies and mobile UX | Representative desktop/mobile journeys reviewed |
| 8 | Migration, regression, Razorpay test mode and deployment | Acceptance checklist and recovery procedure verified |

Each implementation phase should identify files/API/database changes, tests run and unresolved errors. No phase should be called complete while its UI and backend are disconnected. This document does not authorize automatic publication or deployment.

## 13. Acceptance checklist

### Registration and login

- Exactly Broker and Self Owner appear on public registration.
- Selected identity survives email verification and Google sign-in.
- Duplicate email offers sign-in or account upgrade instead of another account.
- Approved brokers land in Broker; Self Owners land in Self Owner.
- Pending/rejected brokers see useful progress or correction screens.
- Header immediately shows the authenticated account and correct dashboard link.
- Sign-out clears the account UI and protected access.
- Administrator access stays separate from public listing choices.

### Broker approval

- Authorized administrator can approve a pending application.
- Unauthorized reviewers and self-review remain blocked.
- Verification, role assignment and user roles update atomically.
- Existing sessions and subsequent logins use the right workspace.
- Rejection explains what to fix; resubmission does not create duplicate applications.
- Broker permission does not itself mark property ownership verified.

### Self Owner and payments

- Account can save its own property and cannot edit another user's property.
- ₹100 equals 10000 paise and comes from server configuration.
- Self Owner cannot buy broker pricing or submit a multi-property batch.
- Agreed one-property policy holds under concurrent requests and retries.
- Captured payments are checked with Razorpay; forged callbacks do not grant entitlement.
- Browser closure and delayed/duplicate webhooks reconcile correctly.
- Failed payments preserve drafts; failed submission preserves the payment allocation.
- Moderation controls publication; payment alone does not publish.
- Receipt/history are accurate and do not claim an unsupported tax invoice.

### Website quality

- Desktop and mobile header, form and checkout journeys work.
- Empty states and metrics reflect actual data.
- Private pages and ownership documents are not publicly indexed/exposed.
- TypeScript, lint, relevant unit/API/database tests, browser checks and production build pass.
- Real Razorpay test-mode acceptance is recorded before enabling live payments.

## 14. Decisions to send back in one message

You can approve or revise the complete plan and answer these together:

- Account names: Broker / Self Owner, or your preferred wording.
- Broker approval: manual or another explicitly defined process.
- Self Owner limit: one active property or one property for the account's lifetime.
- ₹100 listing duration and whether replacement/relisting is allowed.
- Supported Self Owner purposes: sale only, or sale and rent.
- Whether the same account may use both workspaces.
- Tax presentation and the rejection/refund policy.
- Any areas of the website inventory above that you want excluded or prioritized.

After those decisions, implementation can be delivered as one coordinated change set instead of further disconnected login screens and access messages.

# LAND SPACE FINDER — BE-07 ACCOUNT ECOSYSTEM IMPLEMENTATION & VERIFICATION REPORT

**Milestone**: BE-07 OF 14 — Buyer, Tenant & Property Owner Account Ecosystem  
**Date**: 2026-11-26  
**Environment Audited**: Next.js `15.5.29` (App Router), React `19.0.0`, TypeScript `5.7.3`, Tailwind CSS `3.4.17`, MongoDB Atlas (`landspacefinder`) via Mongoose `9.12.3` + Prisma-style adapter, Vitest `3.2.7`, Playwright Chromium  
**Live Server Status**: Running in locked Two-Surface Public Launch Mode (`PUBLIC_LAUNCH_MODE=true`) at `http://localhost:3005` (temporary isolated test-only port `3006` server terminated cleanly after verification).

---

## Status Classification Legend

- **ALREADY IMPLEMENTED** — Existing working code audited and reused without rebuilding.
- **IMPLEMENTED DURING BE-07** — Genuine gap fixed, hardened, or added during BE-07.
- **VERIFIED BY TEST** — Executed and verified via Vitest, Playwright Chromium, and/or live read-only MongoDB query.
- **AVAILABLE IN CURRENT LAUNCH** — Live and publicly accessible under `PUBLIC_LAUNCH_MODE=true`.
- **INTENTIONALLY LOCKED** — Gated server-side (`404` routes / `403` APIs) pending future rollout approval.
- **MISSING EXTERNAL CONFIGURATION** — Provider credentials (SMTP/Resend, OTP, Cloudinary) unset in local environment.
- **REQUIRES MANUAL REVIEW** — Operational or legal sign-off needed prior to customer launch.
- **BLOCKED** — Cannot execute live without external third-party provider credentials.
- **PRODUCTION-READY** — Hardened and verified for controlled future activation.

---

## 1. Existing Account Architecture Audit

A complete repository and database audit confirmed that Land Space Finder already contains a substantial multi-role account foundation backed by MongoDB Atlas (`users`, `role_assignments`, `authentication_sessions`, `user_profiles`, `owner_profiles`, `saved_properties`, `saved_search`, `enquiries`, `leads`, `property_analytics_dailies`, `notifications`, `audit_logs`).

| Subsystem | Pre-BE-07 Audit Status | BE-07 Action Taken | Final Classification |
| :--- | :--- | :--- | :--- |
| Session Auth (`scrypt` + opaque hashed cookies + CSRF + rate limiting) | COMPLETE & TESTED | Reused untouched; verified live IP rate limiting (`429`) & non-admin launch lock | ALREADY IMPLEMENTED · VERIFIED BY TEST · PRODUCTION-READY |
| Registration & Email Verification (`/api/auth/register`, `/verify-email`) | IMPLEMENTED & INTENTIONALLY LOCKED | Audited validation & feature gate (`403 PUBLIC_REGISTRATION_DISABLED`) | ALREADY IMPLEMENTED · INTENTIONALLY LOCKED · MISSING EXTERNAL CONFIGURATION (Resend SMTP) |
| Phone OTP Verification | MISSING EXTERNAL PROVIDER | Preserved honest `phoneVerifiedAt: null` state; zero simulated OTP verification | BLOCKED (No authorized OTP provider configured) |
| Buyer Dashboard (`/dashboard/buyer*`) | PARTIAL (stale PostgreSQL copy, mixed sent/received enquiry count, no saved-search rename/update, silent drop of unpublished saved properties, missing sub-route feature locks) | Fixed enquiry count separation, added publication-safe `unavailableItems`, added Saved Search `PATCH` + inline manager, enforced sub-route feature locks + `noindex` | IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED |
| Tenant Dashboard (`/dashboard/tenant`) | PARTIAL (missing `isFeatureEnabledServer("tenant_dashboard")`, mixed buy/rent counts, no rental tabs) | Enforced server-side `tenant_dashboard` lock, scoped rental KPIs, added `All / Buy / Rent & PG` filters on reused shortlist & enquiries views | IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED |
| Owner Dashboard (`/dashboard/owner*`) | IMPLEMENTED BUT SECURITY GAPS (9 sub-pages missing `owner_dashboard` check; `getOwnerPropertyDetail`, `listOwnerEnquiries`, `getOwnerEnquiryDetail`, `listOwnerEnquiriesEnhanced`, `executeOwnerEnquiryAction`, analytics & posting services missing launch-mode/role guards; `isVerifiedOwner` falsely derived from role alone) | Enforced `isFeatureEnabledServer("owner_dashboard")` across all 9 Owner sub-pages, added `assertFutureModuleAvailable` + role guards across all Owner/CRM/Analytics/Posting services, fixed Phase 26 `isVerifiedOwner: false` | IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED |
| Account Privacy Summary & Self-Service Deactivation | MISSING | Added `getAccountPrivacySummary`, `deactivateOwnAccount`, `/api/account/privacy`, `/api/account/deactivate`, and Account Settings UI sections | IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED |

---

## 2. Existing Buyer Dashboard Status

- **Routes Audited**: `/dashboard/buyer`, `/dashboard/buyer/saved-properties`, `/dashboard/buyer/enquiries`.
- **Reused**: [RoleDashboard](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/role-dashboard.tsx), [SavedPropertiesView](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/saved-properties-view.tsx), [BuyerEnquiriesView](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/buyer/buyer-enquiries-view.tsx).
- **Gaps Completed**:
  - Separated `sentEnquiries` (`senderId === actor.userId`) from `receivedEnquiries` so multi-role users see accurate Buyer counts.
  - Replaced all 5 stale `"PostgreSQL"` labels with accurate Land Space Finder wording.
  - Added [SavedSearchesManager](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/saved-searches-manager.tsx) directly inside Buyer & Tenant overview for renaming, changing alert frequency, reapplying canonical URLs, and deleting saved searches.
  - Added server-side feature gates + `robots: { index: false, follow: false }` on `/dashboard/buyer/saved-properties` and `/dashboard/buyer/enquiries`.
- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.

---

## 3. Existing Tenant Dashboard Status

- **Route Audited**: [src/app/dashboard/tenant/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/tenant/page.tsx).
- **Security Gap Fixed**: Added missing `if (!(await isFeatureEnabledServer("tenant_dashboard"))) notFound();` + `noindex/nofollow` metadata.
- **Rental Workflow Reuse**: Reused `RoleDashboard`, `SavedPropertiesView` (`?purpose=rent`), and `BuyerEnquiriesView` (`?purpose=rent`) without creating duplicate dashboards or collections; scoped Tenant KPIs strictly to `RENT`/`LEASE`/`PG` saved properties and searches, and displayed `/mo` and `/bed/mo` rental pricing semantics cleanly.
- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED** (separate Rental Management / Rent Payments modules remain untouched and locked).

---

## 4. Existing Owner Dashboard Status

- **Routes Audited**: `/dashboard/owner`, `/dashboard/owner/properties`, `/dashboard/owner/properties/new`, `/dashboard/owner/properties/[id]`, `/dashboard/owner/properties/[id]/edit`, `/dashboard/owner/properties/[id]/analytics`, `/dashboard/owner/enquiries`, `/dashboard/owner/profile`, `/dashboard/owner/settings`, `/dashboard/owner/notifications`, `/dashboard/properties/[id]/preview`.
- **Security & Governance Gaps Fixed**:
  - Added `isFeatureEnabledServer("owner_dashboard")` + `noindex/nofollow` to all 9 Owner sub-pages that previously lacked explicit feature-flag enforcement.
  - Enforced `assertOwnerAccountAccess` / `assertFutureModuleAvailable` + advertiser role checks on `getOwnerPropertyDetail`, `listOwnerEnquiries`, `getOwnerEnquiryDetail`, `listOwnerEnquiriesEnhanced`, `executeOwnerEnquiryAction`, `getOwnerPropertyAnalytics`, `getOwnerAccountAnalyticsOverview`, and `posting-service.ts`.
  - Fixed Phase 26 ownership claim integrity in [src/modules/owner/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/owner/service.ts#L1010) so `isVerifiedOwner` is never set `true` solely from the `OWNER` role.
- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.

---

## 5. Components Reused

- [DashboardFrame](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/dashboard-frame.tsx), [RoleDashboard](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/role-dashboard.tsx), [SavedPropertiesView](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/saved-properties-view.tsx), [BuyerEnquiriesView](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/buyer/buyer-enquiries-view.tsx), [AccountSettings](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/account-settings.tsx), [OwnerOverviewView](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/owner/owner-overview-view.tsx), [SellerPropertiesManager](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/seller-properties-manager.tsx), [OwnerEnquiriesConsole](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/owner/owner-enquiries-console.tsx), [OwnerProfileEditor](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/owner/owner-profile-editor.tsx), [OwnerSettingsConsole](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/owner/owner-settings-console.tsx), and existing 9-step `/post-property` Property Posting Wizard. Zero duplicate dashboards or duplicate collections created.

---

## 6. Files Modified & Added

### New Files Created
- [src/app/api/account/privacy/route.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/account/privacy/route.ts)
- [src/app/api/account/deactivate/route.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/account/deactivate/route.ts)
- [src/components/dashboard/saved-searches-manager.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/saved-searches-manager.tsx)
- [tests/be07-account-ecosystem-unit.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be07-account-ecosystem-unit.test.ts)
- [tests/be07-idor-and-api-security.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be07-idor-and-api-security.test.ts)
- [e2e/account-ecosystem-and-locks.spec.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/e2e/account-ecosystem-and-locks.spec.ts)

### Existing Files Hardened / Completed
- [src/modules/auth/account-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/auth/account-service.ts)
- [src/components/dashboard/account-settings.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/account-settings.tsx)
- [src/validations/search-config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/validations/search-config.ts)
- [src/modules/search/saved-search-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/search/saved-search-service.ts)
- [src/app/api/account/saved-searches/[id]/route.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/account/saved-searches/%5Bid%5D/route.ts)
- [src/modules/properties/saved-property-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/properties/saved-property-service.ts)
- [src/components/dashboard/saved-properties-view.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/saved-properties-view.tsx)
- [src/components/dashboard/role-dashboard.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/role-dashboard.tsx)
- [src/components/buyer/buyer-enquiries-view.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/buyer/buyer-enquiries-view.tsx)
- [src/modules/crm/enquiry-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/crm/enquiry-service.ts)
- [src/modules/owner/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/owner/service.ts)
- [src/modules/properties/analytics-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/properties/analytics-service.ts)
- [src/modules/properties/posting-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/properties/posting-service.ts)
- [src/app/dashboard/tenant/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/tenant/page.tsx)
- [src/app/dashboard/buyer/saved-properties/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/buyer/saved-properties/page.tsx)
- [src/app/dashboard/buyer/enquiries/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/buyer/enquiries/page.tsx)
- All 9 Owner sub-pages under `src/app/dashboard/owner/**`.

---

## 7. Authentication and Registration

- **Status**: **ALREADY IMPLEMENTED · VERIFIED BY TEST · INTENTIONALLY LOCKED (Public Signup)**.
- Verified in [src/modules/auth/identity-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/auth/identity-service.ts) and [src/validations/auth.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/validations/auth.ts):
  - `scrypt` salted password hashing with constant-time dummy hash check on unknown emails (prevents email enumeration).
  - Strict `registrationSchema` (`min(12)` password, international phone normalization, `termsAccepted: true`, enum restricted to `BUYER | TENANT | OWNER | BROKER | BUILDER` — rejects `SUPER_ADMIN`).
  - Duplicate email/phone check returns generic `409 ACCOUNT_EXISTS` without leaking which identifier collided.
  - `POST /api/auth/register` returns `403 PUBLIC_REGISTRATION_DISABLED` in current launch mode (`PUBLIC_LAUNCH_MODE=true`), and non-admin logins return `403 PUBLIC_LAUNCH_ADMIN_ONLY`.
  - Email verification & password reset use hashed one-time opaque tokens (`24h` / `1h` expiry) with full session revocation on reset/change; production email delivery remains **MISSING EXTERNAL CONFIGURATION / BLOCKED** until `RESEND_API_KEY` + `EMAIL_FROM` are provisioned.

---

## 8. Session Management

- **Status**: **ALREADY IMPLEMENTED · VERIFIED BY TEST · PRODUCTION-READY**.
- HTTP-only signed opaque cookie mapped to SHA-256 `tokenHash` in `authentication_sessions` (zero tokens stored in `localStorage` or `sessionStorage`).
- Verified session expiry (`12h` standard / `30d` remember-me), logout revocation, per-session revocation (`/api/account/sessions/[sessionId]`), password-change/reset bulk revocation, and deactivation bulk revocation.

---

## 9. Account Profile Management

- **Status**: **ALREADY IMPLEMENTED · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Reused `/api/account/profile`, `/api/account/preferences`, `/api/account/email`, `/api/account/password`, and `/api/owner/profile` (`OwnerProfileEditor`).
- Ownership verified strictly against `actor.userId`, phone changes clear `phoneVerifiedAt: null`, business detail edits reset broker/builder verification, and role escalation via profile payloads is blocked by strict Zod schemas.

---

## 10. User and Role Relationships

- **Live MongoDB Atlas Baseline Verified** (zero orphans):
  - `users`: `8` (`ACTIVE`, verified, `deletedAt: null`)
  - `role_assignments`: `17` (`orphanRoleCount: 0`)
  - Multi-role accounts verified (`BUYER + TENANT`, `BUYER + OWNER`, `BUYER + ADMIN + SUPER_ADMIN`, `BUYER + BROKER + AGENCY_ADMIN`, `BUYER + BUILDER`, pending `BROKER`).
  - Active role switching (`/api/account/role`) validates that the requested role is genuinely active in `actor.roles` before updating the session.

---

## 11. Saved Property Integration

- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Reused `saved_properties` collection (unique compound index `{ userId: 1, propertyId: 1 }`) and [saved-property-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/properties/saved-property-service.ts).
- **Publication Safety (Phase 15)**: Splits live public listings into `items` and unpublished/paused/sold/rented/archived/deleted bookmarks into `unavailableItems` (`{ propertyId, savedAt, notes, statusLabel }` — zero private draft title/price/slug exposed, with safe `"Remove"` action).
- **Visual QA Defect Caught & Fixed**: Initial visual QA spotted `owner.roles` missing from the `listUserSavedProperties` include override, causing `mapPropertyToSummary` to throw; fixed immediately, locked with a unit test guard, and verified live against MongoDB Atlas (`buyerDbStatus: "connected"`, `2` active items; `tenantDbStatus: "connected"`, `2` active items).

---

## 12. Saved Search Integration

- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Reused `saved_search` collection and [saved-search-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/search/saved-search-service.ts).
- Added `savedSearchUpdateSchema` + `updateUserSavedSearch` + `PATCH /api/account/saved-searches/[id]` with strict `.strict()` filter validation rejecting unknown keys & raw MongoDB operators (`$where`, `$ne`, etc.) and XSS payloads.
- Reapplies exact canonical query URL via `serializeAdvancedSearchUrl` (100% parity with public search compiler).
- Saved-search alert match collection (`saved_search_alert_match`, `4` existing rows) preserved safely without enabling automated customer emails/WhatsApp.

---

## 13. Buyer Enquiry History

- **Status**: **ALREADY IMPLEMENTED + HARDENED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- `listBuyerEnquiriesAndVisits` scopes strictly to `{ senderId: actor.userId }`, maps internal CRM lead states through `BUYER_SAFE_STATUS_LABELS` (zero internal Super Admin/agent notes leaked), and enforces `assertFutureModuleAvailable` in public launch mode.
- Guest public enquiries remain 100% functional without forced account creation and are never auto-linked to newly registered accounts by phone/email match.

---

## 14. Tenant Rental Workflows

- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Tenant overview counts rental-specific saved listings & searches (`RENT` / `LEASE` / `PG`), links to pre-filtered `?purpose=rent` views on `SavedPropertiesView` and `BuyerEnquiriesView`, displays `/mo` and `/bed/mo` rent indicators without confusing security deposits with monthly rent, and keeps rental payment/management modules locked.

---

## 15. Owner Property CRUD

- **Status**: **ALREADY IMPLEMENTED + HARDENED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Reused the 9-step `/post-property` wizard, `/api/account/properties*`, `/api/owner/properties/[id]`, and `posting-service.ts`.
- Enforced `assertFutureModuleAvailable` across listing reads/mutations (allowing Super Admin operations in launch mode while blocking non-admin access), optimistic concurrency (`expectedVersion`), strict ownership (`ownerId === actor.userId || listedById === actor.userId`), and dynamic taxonomy validation.

---

## 16. Owner Draft Preview

- **Status**: **ALREADY IMPLEMENTED · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Audited [src/app/dashboard/properties/[id]/preview/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/properties/%5Bid%5D/preview/page.tsx): enforces server-side actor verification via `getPublicPropertyDetailBySlug(..., { actor, allowDraftPreview: true })`, returns `robots: { index: false, follow: false }`, and never relies on `?preview=true` query flags.

---

## 17. Property Moderation

- **Status**: **ALREADY IMPLEMENTED · VERIFIED BY TEST · PRODUCTION-READY**.
- `executeOwnerPropertyStatusAction` transitions Owner `SUBMIT`/`RESUBMIT` strictly to `PENDING_MODERATION` when `requireModeration: true` (default), preventing Owners from setting `ACTIVE` directly or self-approving listings. Every transition appends to `PropertyStatusHistory`, `PropertyModerationHistory`, and `AuditLog`.

---

## 18. Media Authorization

- **Status**: **ALREADY IMPLEMENTED · VERIFIED BY TEST · PRODUCTION-READY (Local Dev Storage; Cloud Media Pending Prod Env)**.
- Audited [src/modules/media/access-policy.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/media/access-policy.ts):
  - Plain Buyers/Tenants blocked from uploading `PROPERTY_PHOTO` (`403`).
  - Owner A blocked from reading, archiving, or replacing Owner B's private assets (`403`).
  - Permanent deletion strictly restricted to `SUPER_ADMIN` (`403`).
  - Private document downloads protected by HMAC-signed, short-lived, user+asset-bound tokens (`verifyPrivateMediaAccessToken`).

---

## 19. Owner Enquiry Isolation

- **Status**: **HARDENED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Hardened `listOwnerEnquiries`, `getOwnerEnquiryDetail`, `listOwnerEnquiriesEnhanced`, and `executeOwnerEnquiryAction` with server-side launch-mode + owner/advertiser role checks (`403` for Buyers/Tenants) and strict `{ recipientUserId: actor.userId } OR { property: ownedScope }` scoping (`403`/`404` on cross-owner IDs). Global Admin Enquiries & Leads remains locked.

---

## 20. Owner Property Analytics

- **Status**: **ALREADY IMPLEMENTED + HARDENED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- [src/modules/properties/analytics-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/properties/analytics-service.ts) records only genuine non-bot, non-owner, non-staff, 15-minute deduplicated public property views into `property_analytics_dailies` (`98` genuine rows in DB), displays real zero states when no traffic exists, and now enforces server-side launch-mode + advertiser role boundaries. Advanced Analytics remains locked.

---

## 21. Account Notification Readiness

- **Status**: **ALREADY IMPLEMENTED · MISSING EXTERNAL CONFIGURATION (Resend Email / SMS OTP) · INTENTIONALLY LOCKED (WhatsApp/AI)**.
- Audited `notifications` (`38` rows), `notification_outbox_events` (`42` rows), `notification_templates` (`22` rows), and `user_notification_preferences` (`8` rows). Idempotent queueing, per-user opt-in preferences, and in-app notifications exist; zero real customer emails/WhatsApp messages were dispatched during testing.

---

## 22. Account Privacy

- **Status**: **IMPLEMENTED DURING BE-07 · VERIFIED BY TEST · INTENTIONALLY LOCKED**.
- Added `getAccountPrivacySummary` + `GET /api/account/privacy` + Privacy & Data Summary card in [AccountSettings](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/account-settings.tsx): masks phone numbers (`*******0001`), shows honest verified vs unverified contact flags, active session/consent/resource counts, and clear retention wording without claiming unverified legal compliance certification.
- Added `deactivateOwnAccount` + `POST /api/account/deactivate`: requires current password re-authentication, blocks Admin self-deactivation (`403`), sets `AccountStatus.DEACTIVATED`, revokes all active sessions & unconsumed tokens immediately, preserves owned property listings intact, and writes an immutable `AuditLog`.

---

## 23. Cross-Account Security Tests (IDOR / BOLA)

- Verified in [tests/be07-idor-and-api-security.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be07-idor-and-api-security.test.ts) & [tests/be07-account-ecosystem-unit.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be07-account-ecosystem-unit.test.ts):
  - Buyer B deleting Buyer A's saved property -> **`404`**
  - Buyer B renaming/updating/deleting Buyer A's saved search -> **`404`**
  - Buyer B cancelling Buyer A's site visit -> **`403`**
  - Plain Buyer/Tenant calling `/api/owner/enquiries`, `/api/owner/properties/[id]`, `/api/owner/properties/[id]/analytics` -> **`403`**
  - Owner B reading/editing Owner A's private draft (`/api/account/properties/[id]`) -> **`403`**
  - Owner B reading/updating Owner A's enquiry (`/api/owner/enquiries/[id]`) -> **`404` / `403`**
  - Owner A accessing/archiving Owner B's private verification document -> **`403`**
  - Cross-origin CSRF `POST`/`PATCH`/`DELETE` across deactivation, saved searches & saved properties -> **`403`**
  - Public registration role escalation (`SUPER_ADMIN`) & MongoDB operator injection (`$where`) -> **Rejected by Zod (`400`)**

---

## 24. API Integration Results

- **Vitest Full Suite**: **72 / 72 test files passed · 483 / 483 tests passed · 0 errors** (including 19 new BE-07 unit & API/IDOR tests across [be07-account-ecosystem-unit.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be07-account-ecosystem-unit.test.ts) and [be07-idor-and-api-security.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be07-idor-and-api-security.test.ts)).

---

## 25. Playwright Results

- **Locked Production Launch Mode (`http://localhost:3005`, `PUBLIC_LAUNCH_MODE=true`)**:
  - **10 / 10 passed** across `e2e/account-ecosystem-and-locks.spec.ts` + `e2e/society-and-stamp-duty.spec.ts` (Desktop + Mobile): verified all **17** customer dashboard routes return `404`, all **9** protected Account/Buyer/Owner APIs return `401`, `POST /api/auth/register` returns `403 PUBLIC_REGISTRATION_DISABLED`, CSRF `POST /api/account/deactivate` returns `403`, Super Admin `/dashboard/owner` redirects to `/admin`, Super Admin `/api/account/privacy` returns `200`, and Super Admin self-deactivation returns `403`.
  - Rapid repeated re-run against `127.0.0.1` also verified live MongoDB-backed IP rate limiting (`429 RATE_LIMITED` on `/api/auth/register` & login throttle).
- **Isolated Test-Only Multi-Role Mode (`http://localhost:3006`, `PUBLIC_LAUNCH_MODE=false`, temporary & terminated)**:
  - Verified live Chromium journeys for **Buyer** (`buyer@bhumisetu.in`: overview, zero stale PostgreSQL copy, saved properties, enquiries, privacy summary, `403` on `/api/owner/enquiries`, clean logout), **Tenant** (`tenant@bhumisetu.in`: rental workspace, rental shortlist, `390×844` mobile `0px` overflow, clean logout), and **Owner** (`owner@bhumisetu.in`: Owner portal, My Properties, Enquiries, Profile, Settings, `403` on `/api/admin/settings/features`, clean logout).

---

## 26. Mobile QA

- Verified at `390×844` mobile viewport across Buyer, Tenant, and Owner dashboards in real Chromium (`05-buyer-mobile.png`, `09-tenant-mobile.png`, `16-owner-mobile.png`):
  - **Horizontal overflow**: **`0px`** on every single captured page.
  - Responsive scrollable navigation tabs, role switcher, stacked metric cards, and zero hover-only critical actions.

---

## 27. Actual Screenshots (20 Real Chromium Captures)

All screenshots stored in `/Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/` (`overflow: 0` across all 20):

- **Buyer (Isolated Port `3006`)**:
  - [01-buyer-dashboard-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/01-buyer-dashboard-desktop.png)
  - [02-buyer-saved-properties-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/02-buyer-saved-properties-desktop.png) *(captured pre-fix showing defect that triggered the `owner.roles` fix; live post-fix verified `2` active properties via live MongoDB Atlas read check)*
  - [03-buyer-enquiries-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/03-buyer-enquiries-desktop.png)
  - [04-buyer-account-settings-privacy-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/04-buyer-account-settings-privacy-desktop.png)
  - [05-buyer-mobile.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/05-buyer-mobile.png)
- **Tenant (Isolated Port `3006`)**:
  - [06-tenant-dashboard-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/06-tenant-dashboard-desktop.png)
  - [07-tenant-saved-rentals-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/07-tenant-saved-rentals-desktop.png)
  - [08-tenant-rental-enquiries-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/08-tenant-rental-enquiries-desktop.png)
  - [09-tenant-mobile.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/09-tenant-mobile.png)
- **Owner (Isolated Port `3006`)**:
  - [10-owner-dashboard-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/10-owner-dashboard-desktop.png)
  - [11-owner-my-properties-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/11-owner-my-properties-desktop.png)
  - [12-owner-enquiries-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/12-owner-enquiries-desktop.png)
  - [13-owner-profile-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/13-owner-profile-desktop.png)
  - [14-owner-settings-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/14-owner-settings-desktop.png)
  - [15-owner-post-property-wizard-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/15-owner-post-property-wizard-desktop.png)
  - [16-owner-mobile.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/16-owner-mobile.png)
- **Security & Locks (Live Locked Port `3005`)**:
  - [20-locked-buyer-404-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/20-locked-buyer-404-desktop.png)
  - [21-locked-owner-404-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/21-locked-owner-404-desktop.png)
  - [22-login-gate-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/22-login-gate-desktop.png)
  - [23-locked-admin-enquiries-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be07-screenshots/23-locked-admin-enquiries-desktop.png)

---

## 28. Database Integrity Verification

| Collection | BEFORE BE-07 | AFTER BE-07 | Integrity Check |
| :--- | :---: | :---: | :--- |
| `users` | `8` | `8` | 0 created, 0 deleted, 0 mutated |
| `role_assignments` | `17` (`0` orphans) | `17` (`0` orphans) | 100% intact |
| `properties` | `8` | `8` | 100% intact |
| `saved_properties` | `4` | `4` | 100% intact (live read verified 2 buyer + 2 tenant) |
| `saved_search` | `4` | `4` | 100% intact |
| `enquiries` | `5` | `5` | 100% intact |
| `platform_feature_flags` | `2` | `2` | Exact same timestamps & states |

---

## 29. Performance Findings

- All audited collections already have optimal compound/unique indexes:
  - `authentication_sessions`: `tokenHash_1 (unique)`, `userId_1_revokedAt_1_expiresAt_1`
  - `saved_properties`: `userId_1_propertyId_1 (unique)`, `userId_1_createdAt_1`
  - `saved_search`: `userId_1_isActive_1`, `userId_1_updatedAt_1`
  - `enquiries`: `senderId_1_createdAt_1`, `recipientUserId_1_status_1`, `propertyId_1_status_1`
  - `role_assignments`: `userId_1_role_1 (unique)`, `userId_1_status_1`
- All dashboard loaders (`DashboardLayout`, `RoleDashboard`, `getOwnerDashboardOverview`, `getAccountPrivacySummary`) execute parallel `Promise.all` queries with bounded `take` pagination (`<= 100`) and `Cache-Control: no-store` on private endpoints. Zero unnecessary indexes added.

---

## 30. Test Commands and Outputs

| Command | Result |
| :--- | :--- |
| `npm run deploy:check` (`env:validate` + `tsc --noEmit` + `eslint src tests --max-warnings=0` + `vitest run`) | **PASS** — 11 env checks pass (0 fail), 0 TS errors, 0 ESLint warnings/errors, **72 / 72 Vitest files · 483 / 483 tests passed** |
| `npm run build` | **PASS** — Clean Next.js `15.5.29` production build |
| `E2E_BASE_URL=http://localhost:3005 ... npx playwright test e2e/account-ecosystem-and-locks.spec.ts e2e/society-and-stamp-duty.spec.ts` | **PASS** — 10 / 10 locked launch mode E2E passed (Desktop + Mobile) |
| Live MongoDB read-only verification (`listUserSavedProperties` + AFTER snapshot) | **PASS** — `buyerDbStatus: "connected"` (2 items), `tenantDbStatus: "connected"` (2 items), zero feature-flag drift |

---

## 31. Production Build Result

- `next build` exited with code `0`. Shared first-load JS: `103 kB`; `/dashboard/settings`: `3.26 kB`; `/dashboard/tenant`: `2.86 kB`; `/api/account/privacy` & `/api/account/deactivate` compiled as dynamic server routes.

---

## 32. Feature State Before/After Matrix

- `git diff --stat src/modules/features/`: **EMPTY (0 bytes modified)**.
- `FEATURE_REGISTRY.length`: **27** before, **27** after.
- Default `ACTIVE` features (6): `admin_dashboard_auth`, `admin_feature_management`, `admin_media_library`, `admin_property_management`, `admin_website_cms`, `public_website_core` — **100% unchanged**.
- Default non-`ACTIVE` / Locked features (21): `buyer_dashboard`, `tenant_dashboard`, `owner_dashboard`, `broker_agency_dashboard`, `builder_dashboard`, `public_account_registration`, `admin_enquiries_and_listing_requests`, `admin_categories_and_fields`, `admin_locations`, `admin_blog_guides_and_faqs`, `admin_branding_and_seo`, `admin_contact_and_essential_settings`, `advanced_crm_modules`, `subscriptions_management`, `payments_and_checkout`, `advertisement_management`, `advanced_analytics`, `ai_property_matching`, `ai_chatbot`, `whatsapp_automation`, `ai_voice_calling` — **100% unchanged**.
- MongoDB `platform_feature_flags` rows (exact byte-for-byte match BEFORE vs AFTER):
  1. `admin_enquiries_and_listing_requests`: `READY_TO_ENABLE` (`updatedAt: 2026-11-24T12:08:44.577Z`) — **UNCHANGED**
  2. `buyer_dashboard`: `ACTIVE` (`updatedAt: 2026-11-25T13:03:27.146Z` — pre-existing prior to BE-06/BE-07; still blocked at runtime with `404` by `PUBLIC_LAUNCH_MODE=true`) — **UNCHANGED**

---

## 33. Remaining Defects & Transparent Notes

1. **Pre-existing `buyer_dashboard: ACTIVE` MongoDB row (`2026-11-25T13:03:27.146Z`)**: Untouched to honor Mandatory Feature Lock Preservation; runtime `PUBLIC_LAUNCH_MODE=true` keeps `/dashboard/buyer` locked at HTTP `404`.
2. **Legacy brand string in seeded historical notification rows**: Old seeded notification bodies inside MongoDB (`notifications` collection) contain historical `"BhumiSetu"` copy (visible in `10-owner-dashboard-desktop.png` under Recent Notifications); left untouched because BE-07 forbids rewriting historical user records without explicit migration approval.
3. **External Providers Unconfigured Locally**: Live email delivery (`RESEND_API_KEY` + `EMAIL_FROM`), Phone OTP SMS provider, and Cloud Media (`CLOUDINARY_*`) are **BLOCKED / MISSING EXTERNAL CONFIGURATION** until production credentials are configured.

---

## 34. Rollout Dependencies (Before Enabling Customer Dashboards in Production)

1. Provision transactional email (`RESEND_API_KEY` + verified `EMAIL_FROM`) so registration email verification, email change, and password reset work reliably.
2. Provision durable cloud media (`CLOUDINARY_*` or S3) before enabling Owner property photo uploads on Vercel serverless.
3. Complete legal & privacy policy review (REQUIRES MANUAL REVIEW) before removing `PUBLIC_LAUNCH_MODE=true`.
4. Decide whether to integrate an authorized Indian SMS/OTP provider for `phoneVerifiedAt` or launch with email-verified accounts only.
5. Explicitly activate `public_account_registration`, `buyer_dashboard`, `tenant_dashboard`, and `owner_dashboard` through Super Admin Feature Management only after Steps 1–4 are complete.

---

## 35. BE-08 Readiness

- **READY FOR BE-08**: The Buyer, Tenant, and Owner account ecosystem, IDOR/BOLA object-ownership guards, privacy/deactivation lifecycle, saved resource engines, and server-side feature locks are fully hardened and verified without disturbing Broker/Builder modules or any locked feature flags.

---

## Phase 59 Final Acceptance Checklist

### AUTHENTICATION
- [x] Existing auth reused.
- [x] Registration validation reviewed.
- [x] Sessions secure.
- [x] Logout works.
- [x] Password reset safe.
- [x] Contact verification accurate (email verified flow intact; phone honestly unverified with no fake OTP).
- [x] No unauthorized role escalation.

### BUYER
- [x] Existing Buyer Dashboard reused.
- [x] Saved Properties persist (and unavailable references handled safely).
- [x] Saved Searches persist (with rename, filter update, alert frequency, reapply & delete).
- [x] Filters remain compatible.
- [x] Enquiry history private.
- [x] Correct empty states.
- [x] Responsive UI (`0px` overflow at `390×844`).

### TENANT
- [x] Existing Tenant Dashboard reused (with server-side `tenant_dashboard` lock fixed).
- [x] Rental discovery integration.
- [x] Saved rental properties.
- [x] Rental enquiries.
- [x] Correct pricing semantics (`/mo`, `/bed/mo`).
- [x] Responsive UI (`0px` overflow at `390×844`).

### OWNER
- [x] Existing Owner Dashboard reused.
- [x] Property creation wizard verified.
- [x] Draft persistence verified.
- [x] Secure preview audited (`noindex`, server-side ownership).
- [x] Property editing verified.
- [x] Safe media handling verified.
- [x] Correct moderation enforced (Owners cannot self-publish `ACTIVE`).
- [x] Enquiry visibility restricted (role + ownership isolation).
- [x] Analytics reflect actual data (no fake KPIs).

### SECURITY
- [x] Cross-account access denied (IDOR/BOLA suite verified).
- [x] Property ownership enforced.
- [x] Server-side role authorization enforced across all Owner/CRM/Analytics services.
- [x] Feature gates enforced across all Buyer, Tenant & Owner sub-routes and APIs.
- [x] Private drafts protected.
- [x] No unauthorized publishing.
- [x] No sensitive data leakage.

### FEATURE LOCKS
- [x] Buyer Dashboard remains locked (`404` under `PUBLIC_LAUNCH_MODE=true`).
- [x] Tenant Dashboard remains locked (`404`).
- [x] Owner Dashboard remains locked (`404`).
- [x] Broker Dashboard remains locked (`404`).
- [x] Builder Dashboard remains locked (`404`).
- [x] Enquiries & Leads remains locked.
- [x] Advanced CRM remains locked.
- [x] Payments remains locked.
- [x] Subscriptions remains locked.
- [x] AI/WhatsApp/Voice modules remain locked.
- [x] All other existing feature states preserved byte-for-byte.

### QUALITY
- [x] Unit tests executed (**72 / 72 files · 483 / 483 tests**).
- [x] API tests executed.
- [x] Browser E2E executed (locked port `3005` + isolated port `3006`).
- [x] Mobile UX checked (`390×844`, `0px` overflow).
- [x] Security tests executed.
- [x] Production build passes (`next build` exit 0).
- [x] Existing active modules remain functional.

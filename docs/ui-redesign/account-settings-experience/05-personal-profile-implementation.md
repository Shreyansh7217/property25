# 05 — Personal Profile Implementation (Phase 27)

## Files Implemented

- `src/components/dashboard/profile-editor.tsx` (upgraded `ProfileEditor` + exported `AccountProfileData` type)
- `src/app/dashboard/profile/page.tsx` (passes full `getOwnAccount` server payload)

## Key Functional & UX Improvements

1. **Identity Header (`AccountProfileSummary`):**
   - Renders `Avatar` (`72px` desktop / `56px` mobile) with live initials derived from `values.fullName` (and real `avatarUrl` image when present in DB).
   - Displays server-authorized `accountType`, account `status` badge, verified/pending `email` badge, masked `phone` + verification badge, `Member since` date, and `Last sign-in` timestamp.
   - Honestly documents that initials avatars update automatically from account name without fabricating a non-existent photo upload control.
2. **Structured Personal Details Form:**
   - Clean 2-column grid for `Full name` (required, client-validated `>= 2` chars before request) and `Preferred city`, plus `Ownership type` when `accountType === "OWNER"`.
   - Role-conditional business blocks for `BROKER` (`agencyName`, `brokerCity`, `businessEmail`, `businessPhone`, `reraRegistrationNo`) and `BUILDER` (`companyName`, `authorizedRepresentative`, `businessEmail`, `businessPhone`, `registeredBusinessName`, `operatingCities`, `reraRegistrationNo`).
   - Explicit warning banner (`Alert tone="warning"`) on `BUILDER` profiles explaining that modifying registered business details resets builder verification status and revokes builder publishing privileges until re-reviewed (matching `updateOwnProfile` lines 87–94 in `account-service.ts`).
3. **Dirty-State Tracking & Unsaved Changes Protection:**
   - Tracks deep snapshot equality (`values` vs. `savedValues`).
   - Displays an accessible `Unsaved changes` status indicator and `Discard` button when edits are pending.
   - Registers a `beforeunload` browser confirmation listener while unsaved changes exist, preventing accidental data loss.
   - Replaced legacy hardcoded `hover:bg-[#1D4ED8]` with Burgundy Prime `Button variant="primary"`.
   - Preserves user-entered values on API error and surfaces errors cleanly in `<Alert tone="error">`.
4. **Contact & Verification Overview Card:**
   - Read-only verified contact rows linking directly to `/dashboard/settings#change-email`, `/verify-email` (when unverified), and `/complete-profile` (`Add mobile` / `Update mobile`).
   - Server-authorized active roles display and business verification submission action (`POST /api/account/business-verification`).

## Visual Evidence

- Desktop Buyer Profile: `screenshots/desktop/account-profile-desktop.png`
- Desktop Broker Profile: `screenshots/desktop/account-profile-broker-desktop.png`
- Desktop Builder Profile (with verification warning): `screenshots/desktop/account-profile-builder-desktop.png`
- Dirty State & Save Bar: `screenshots/interaction-states/profile-unsaved-changes.png`
- Mobile Profile (`375px`): `screenshots/mobile/account-profile-mobile.png`

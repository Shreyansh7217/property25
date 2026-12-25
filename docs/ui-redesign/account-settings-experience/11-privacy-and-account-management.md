# 11 — Privacy and Account Management (Phase 27)

## Privacy & Data Transparency (`#privacy` → `GET /api/account/privacy`)

- **On-Demand Live Summary:** Clicking `Inspect my data summary` (or `Refresh summary`) calls `GET /api/account/privacy` (`cache: "no-store"`), displaying `SettingsListSkeleton` while fetching and rendering six tabular Data Footprint cards:
  1. Email Verification (`Verified` / `Not verified` semantic badge)
  2. Phone Verification (`Verified (+91 ••••• ••210)` / `Unverified` / `Not provided`)
  3. Active Sessions count
  4. Saved Shortlist / Saved Searches counts
  5. Submitted Enquiries / Consent Records counts
  6. Owned Properties count
- **Account Metadata & Policy Note:** Displays `Account created`, `Terms accepted`, and `Last sign-in` timestamps alongside the exact `privacyPolicyNote` string returned by `getAccountPrivacySummary`.
- **Policy & Support Links:** Direct clickable links to `/privacy-policy`, `/terms-and-conditions`, and `/contact` (`Privacy support request`).
- **Export Honesty:** Explicitly states *"Self-service archive downloads are not enabled; contact support for formal data requests"* instead of presenting a non-functional download button.

## Account Deactivation Lifecycle (`#deactivate` → `POST /api/account/deactivate`)

- **Honest Distinction (Deactivation vs. Permanent Deletion):** Clearly states that Property25 supports account deactivation (immediate session revocation + blocked future sign-ins until authorized support restoration) while preserving owned property records and legally required audit logs without hard deletion.
- **Administrator Lockout Prevention:** When `accountMeta.isAdmin === true`, hides the deactivation form and displays an `Alert tone="info"` explaining that `ADMIN` / `SUPER_ADMIN` accounts cannot self-deactivate (mirroring server-side `deactivateOwnAccount` enforcement).
- **Multi-Step Deliberate Friction:**
  1. Current password re-entry (`PasswordInputField` with show/hide toggle)
  2. Optional feedback reason (`maxLength={240}`)
  3. Explicit acknowledgment checkbox (`confirmDeactivation`)
  4. Final Radix `AlertDialog` (`DestructiveConfirmDialog`) enumerating exact consequences with `Cancel` and `Yes, deactivate account`.
- **Post-Deactivation State:** Clears password input from state, displays confirmation status, and presents `Return to property25` (`/`).

## Visual Evidence

- Expanded Data Footprint & Privacy Section: `screenshots/interaction-states/security-privacy-expanded.png`
- Account Deactivation Confirmation Dialog: `screenshots/interaction-states/deactivate-confirm-dialog.png`

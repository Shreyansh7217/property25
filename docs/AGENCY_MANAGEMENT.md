# Real Estate Agency Management

## Canonical Multi-Tenant Model

BhumiSetu reuses `Organization` (`type: BROKER_AGENCY`) and `OrganizationMembership` rather than introducing parallel company tables.

### Agency Lifecycle & States

1. **`PENDING_VERIFICATION`**:
   - Created via `POST /api/broker/agency` (`createBrokerAgency`) when `PropertyPostingSettings.allowAgencyCreation` is enabled.
   - Creator must be an active verified/onboarding broker without another active agency membership.
   - Creator automatically receives `OrganizationMembership` with `role: "OWNER"` and `status: "ACTIVE"`.
2. **`VERIFIED`**:
   - Granted exclusively by `SUPER_ADMIN` / verification moderators via `PATCH /api/admin/agencies/[id]/status` (`decision: "VERIFIED"`).
   - Required before posting agency-branded inventory when `PropertyPostingSettings.requireAgencyVerificationForPosting` is true.
   - Editing core corporate/RERA/GSTIN identity (`name`, `legalName`, `reraRegistrationNo`, `gstin`) on an already `VERIFIED` agency triggers `complianceReReviewTriggered = true` and returns the agency to `PENDING_VERIFICATION` until re-reviewed.
3. **`REJECTED` / `SUSPENDED`**:
   - Requires an explicit administrative reason (minimum 5 characters).
   - Suspended agencies allow read-only dashboard inspection (`allowSuspendedRead: true`) while server guards block all team invitations, role edits, property assignments, enquiry assignments, and new/edited agency listings (`403 Forbidden`).

## Operational Settings (`/admin/properties/settings`)

- `allowAgencyCreation`: Enable/disable self-serve agency creation by verified brokers.
- `agencyInvitationExpiryDays`: Validity window (1–30 days, default `7`) for hashed invitation tokens.
- `maxAgencyMembers`: Maximum active members permitted per agency (default `50`).
- `requireAgencyVerificationForPosting`: Enforce `VERIFIED` agency status before publishing/saving inventory under the agency.
- `showBrokerAnalytics`: Global toggle controlling analytics widget visibility in `/dashboard/broker`.

# Broker & Agency Security Verification & Test Report

## Security Invariants Tested

1. **Unauthenticated & Non-Broker Denial**: Guest sessions (`401`) and plain `BUYER` accounts (`403`) are rejected across `/api/broker/*`.
2. **Agency Duplication & Creator Ownership**: `POST /api/broker/agency` assigns creator as `OWNER`, sets `PENDING_VERIFICATION`, and rejects creating a second agency (`409`).
3. **Invitation Cryptography & Replay Resistance**: Only SHA-256 HMAC digests (`tokenHash`) persist in `OrganizationInvitation`; email mismatches return `403`; concurrent or repeated claims fail (`409`).
4. **Organization RBAC Matrix**: Read-only Viewers (`STAFF`) cannot create/edit properties or assign inventory (`403`); `AGENT` users cannot invite team members or mutate unassigned listings (`403`).
5. **Member Revocation Cascade**: Revoking or suspending a team member immediately sets `isActive: false` on their `PropertyAssignment` and `EnquiryAssignment` rows and blocks further property inspection (`403`).
6. **Cross-Agency Tenant Isolation (IDOR)**: Agency B owners/managers attempting to read, assign, or route Agency A properties/enquiries receive `403 Forbidden`.
7. **Suspended Agency Quarantine**: Suspending an agency blocks agency profile edits, team invites, property assignments, and listing saves (`403`) until explicitly reactivated by `SUPER_ADMIN`.
8. **Verification Non-Bypass & Role Integrity**: Editing RERA credentials on `BrokerProfile` triggers re-verification without ever self-elevating `User.roles`.
9. **Public Profile Guardrails**: `/broker/[publicIdentifier]` requires explicit `showPublicProfile: true`; `/agency/[slug]` requires `status: "VERIFIED"`; raw emails, private phones, and draft properties are never exposed publicly.

## Verification Coverage

- **Vitest Mocked API/Service Suite (`tests/broker-agency.test.ts`)**: 7 tests covering Tests A–L across all broker, agency, invitation, assignment, lead, analytics, profile, admin, and CMS endpoints.
- **React Testing Library UI Suite (`tests/broker-agency-ui.test.tsx`)**: 5 component suites covering `BrokerOverviewView`, `SellerPropertiesManager`, `AgencyProfileManager`, `AgencyTeamConsole`, `AgencyAssignmentsConsole`, `BrokerLeadsConsole`, `AdminAgenciesConsole`, and `BrokerDashboardCmsEditor`.
- **Real PostgreSQL End-to-End Flow**: Executed directly against live `bhumisetu_dev` PostgreSQL database verifying full agency lifecycle, invite hash storage, token acceptance/replay, property assignment, member removal revocation, cross-agency IDOR block, suspension/reactivation, and complete teardown (`POST_CLEANUP_PROPERTY_COUNT: 0`, `POST_CLEANUP_TEST_ORG_COUNT: 0`).

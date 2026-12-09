# Owner Dashboard Verification & Tests (Prompt 11)

## Automated Test Coverage
1. **`tests/owner-dashboard.test.ts`**:
   - Validates `OWNER_DASHBOARD_CONFIG` Zod contract and unauthenticated (`401`) protections across `/api/owner/*`.
   - Verifies privacy-safe view analytics (`recordQualifiedPropertyView`): excludes owner views, preview mode, bots, and rapid repeat refreshes within 15 minutes; stores HMAC visitor hash without raw IP leakage.
   - Verifies cross-owner IDOR rejections (`404`) on `/api/owner/properties/[id]`, `/api/owner/properties/[id]/analytics`, and `/api/owner/notifications`.
   - Verifies Pending Revision protection when editing `ACTIVE` listings while `reReviewOnCriticalEdit` is active, plus `decideAdminPropertyRevision` approval & non-admin RBAC (`403`).
   - Verifies owner profile updates without role escalation (`400` on extra `role` field, `phoneVerifiedAt` reset on phone change) and privacy-safe `getPublicOwnerAdvertiserProfile`.
   - Verifies Admin Owner Operations (`GET /api/admin/users/owners` + `PATCH /api/admin/users/owners/[id]/status` pausing active listings on suspension).
   - Verifies empty-inventory `getOwnerDashboardOverview`.
2. **`tests/owner-dashboard-ui.test.tsx`**:
   - Verifies empty onboarding vs live populated `OwnerOverviewView`.
   - Verifies `SellerPropertiesManager` Grid/Table toggle and Pending Revision indicator.
   - Verifies `OwnerPropertyCockpit` moderation timeline + pending revision panel and `OwnerPropertyAnalyticsView` `7d`/`30d`/`90d` toggle.
   - Verifies `OwnerNotificationsConsole`, `OwnerProfileEditor`, `AdminOwnersConsole`, and `OwnerDashboardCmsEditor`.
3. **Real PostgreSQL `bhumisetu_dev` E2E Verification**:
   - Executed end-to-end against live seeded PostgreSQL database across Draft -> Submit -> Approve -> Notifications -> Analytics deduplication -> Pending Revision -> Approve Revision -> Enquiry Inbox -> Public Profile -> Pause/Resume -> Admin Suspend, with full teardown confirming `POST_CLEANUP_PROPERTY_COUNT: 0`.

# Owner Moderation Timeline & Real Notifications

## Moderation History & Status Transitions
Every submission (`SUBMIT`, `RESUBMIT`), owner lifecycle change (`PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `REOPEN_DRAFT`, `ARCHIVE`), published-listing revision (`REVISION_SUBMITTED`, `REVISION_APPROVED`, `REVISION_REJECTED`), and admin decision (`APPROVED`, `CHANGES_REQUESTED`, `REJECTED`, `SUSPENDED`) appends audit records to `PropertyModerationHistory`, `PropertyStatusHistory`, and `AuditLog`.

Owners view the full chronological timeline per listing at `/dashboard/owner/properties/[id]`.

## Real Notification Delivery (`src/modules/notifications/service.ts`)
Notifications are generated transactionally in the `Notification` PostgreSQL model on genuine marketplace events:
- Draft submitted / resubmitted for verification review
- Admin moderation approval, changes requested, rejection, pause, or archive
- Pending revision queued, approved, or rejected
- Owner pause, resume, sold, or rented transitions
- Admin suspension or reactivation of owner accounts (`updateAdminOwnerAccountStatus`)

Owners read, filter (`ALL` / `UNREAD`), and mark single or all notifications read via `/dashboard/owner/notifications`, `GET/PATCH /api/owner/notifications`, and `PATCH /api/owner/notifications/[id]`.

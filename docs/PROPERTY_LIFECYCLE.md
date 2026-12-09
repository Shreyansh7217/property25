# Property Lifecycle & State Machine

## `ListingStatus` States

Defined in `prisma/schema.prisma`, `src/validations/property.ts`, and `src/validations/property-admin.ts`:

- `DRAFT`
- `PENDING_MODERATION` ("Under Review")
- `CHANGES_REQUESTED` ("Changes Requested")
- `ACTIVE` ("Published")
- `PAUSED` ("Paused")
- `UNDER_OFFER`
- `SOLD`
- `RENTED`
- `REJECTED`
- `EXPIRED`
- `ARCHIVED`

## Seller Lifecycle Transitions (`executeOwnerPropertyStatusAction`)

Handled in `src/modules/properties/posting-service.ts` and exposed via `PATCH /api/account/properties/[id]/status`:

- `SUBMIT` / `RESUBMIT`: Allowed from `DRAFT`, `CHANGES_REQUESTED`, or `REJECTED`. Enforces title length and cover photo policy (`PropertyPostingSettings.requireCoverImage`). Routes to `PENDING_MODERATION` whenever `PropertyPostingSettings.requireModeration` is enabled (cannot be bypassed by sellers).
- `PAUSE`: Allowed from `ACTIVE` or `UNDER_OFFER` when `allowPausePublished` is enabled. Immediately hides the listing from public discovery/search/detail endpoints and sets `pausedAt`.
- `RESUME`: Allowed from `PAUSED` -> returns directly to `ACTIVE` and clears `pausedAt`.
- `MARK_SOLD` / `MARK_RENTED`: Allowed from `ACTIVE`, `PAUSED`, or `UNDER_OFFER` -> terminal deal-closed states (`SOLD` / `RENTED`), excluded from public active inventory.
- `REOPEN_DRAFT`: Allowed from `REJECTED` or `CHANGES_REQUESTED` -> returns to `DRAFT`.
- `ARCHIVE`: Soft-closes a listing to `ARCHIVED`.

## Critical Edit Re-Review Policy

When `PropertyPostingSettings.reReviewOnCriticalEdit` is enabled and a non-moderator updates an `ACTIVE` listing changing critical attributes (title, price, subtype, listing purpose, bedroom count, or media count), `saveOrSubmitPropertyListing` automatically transitions `status` back to `PENDING_MODERATION` and logs a `PropertyStatusHistory` entry.

## History & Optimistic Concurrency

- `Property.version` increments atomically on updates (`expectedVersion` mismatch returns HTTP `409 Conflict`).
- Every status change writes `PropertyStatusHistory` and `AuditLog`.

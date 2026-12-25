# 04 — Property Lifecycle & Status Matrix

Derived directly from `executeOwnerPropertyStatusAction()` (`src/modules/properties/posting-service.ts`) and `owner-entitlement.ts`, centralized in `src/components/owner/owner-property-lifecycle.ts`.

| Backend Status | Owner Badge Label | Allowed Owner Transitions | Entitlement / Slot Rule | Public Visibility |
| --- | --- | --- | --- | --- |
| `DRAFT` | Draft | `SUBMIT`, `ARCHIVE` | `SUBMIT` checks `assertOwnerSubmission()` (`₹99` 30-day slot) + title ≥ 10 chars + cover photo | Hidden |
| `PENDING_MODERATION` | Under Review | `ARCHIVE` | Slot held while in review; `ARCHIVE` releases slot | Hidden |
| `CHANGES_REQUESTED` | Changes Requested | `RESUBMIT`, `REOPEN_DRAFT`, `ARCHIVE` | Moderation released slot; `RESUBMIT` re-checks slot & enters review | Hidden |
| `REJECTED` | Rejected | `REOPEN_DRAFT`, `ARCHIVE` | Slot released on rejection | Hidden |
| `ACTIVE` | Published | `PAUSE`, `MARK_SOLD` / `MARK_RENTED`, `ARCHIVE` | `MARK_SOLD`, `MARK_RENTED`, `ARCHIVE` call `releaseOwnerEntitlement()` | Publicly Visible |
| `UNDER_OFFER` | Under Offer | `PAUSE`, `MARK_SOLD` / `MARK_RENTED`, `ARCHIVE` | Same slot release on close/archive | Publicly Visible |
| `PAUSED` | Paused | `RESUME`, `MARK_SOLD` / `MARK_RENTED`, `ARCHIVE` | `RESUME` re-checks `assertOwnerSubmission()` | Hidden |
| `EXPIRED` | Expired | `ARCHIVE` + Renewal Checkout (`₹149` / 30 days) | Expired slot can be renewed via `/dashboard/owner/listing-checkout?renew=...` | Hidden |
| `SOLD` / `RENTED` | Sold / Rented | `ARCHIVE` | Slot released; enquiry & audit history preserved | Hidden |
| `ARCHIVED` | Archived | None (read-only archive) | Slot released; history preserved (never hard-deleted) | Hidden |

All state-changing actions send `expectedVersion` for optimistic concurrency (`409 Conflict` surfaces one-click `Refresh Latest Version`). Destructive or visibility-altering actions (`PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `ARCHIVE`) require explicit `AlertDialog` confirmation.

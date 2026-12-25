# 16 — Property Publication Management

## 1. Supported Lifecycle Transitions (`PATCH /api/account/properties/[id]/status`)

All publication and visibility transitions preserve optimistic concurrency (`expectedVersion`) and pass through the standardized **`PropertyStatusConfirmDialog`** (`AlertDialog`) before mutating server state:

| Command | Available From | Confirmation & Business Rule Enforced |
|---|---|---|
| `SUBMIT` | `DRAFT` | Sends listing to moderation queue; explicitly notes publication requires moderation approval and applicable payment entitlement. |
| `RESUBMIT` | `REJECTED`, `CHANGES_REQUESTED` | Confirms feedback has been addressed; returns to `PENDING_MODERATION` (never auto-publishes). |
| `PAUSE` | `ACTIVE` | Hides property from public discovery while preserving media, analytics, and CRM enquiries. |
| `RESUME` | `PAUSED` | Restores public visibility according to active entitlement period. |
| `MARK_SOLD` | `ACTIVE` (Sale) | Closes active buyer discovery and marks `SOLD`; preserves CRM leads. |
| `MARK_RENTED` | `ACTIVE` (Rent/Lease) | Closes active tenant discovery and marks `RENTED`; preserves CRM leads. |
| `REOPEN_DRAFT` | Supported transitions | Reopens listing as `DRAFT` for editing. |
| `ARCHIVE` | Any non-`ARCHIVED` | Destructive-styled confirmation button; removes from active inventory while preserving customer leads and Razorpay receipts (no hard delete). |

---

## 2. Publication Restrictions Preserved

- Brokers cannot self-approve listings from `DRAFT` or `REJECTED` directly to `ACTIVE`.
- Read-only `STAFF` members and suspended agencies have `canEdit: false`, hiding all mutation controls cleanly in `BrokerPropertyCockpit`.
- All API errors surface in accessible `role="alert"` banners without silently faking success.

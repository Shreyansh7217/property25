# 11 — Commercial Entitlement Architecture

## 1. Authoritative Entitlement Lifecycle

Property25 strictly separates **Payment Capture** from **Entitlement Activation** and **Public Visibility**:

| Stage | Persisted Record | UI Presentation (`ListingPaymentDetail`) |
|---|---|---|
| **Order Created / Pending** | `ListingOrder.status = "PENDING"` or `"CREATING"`, `ListingItem.status = "PENDING"` | Badge: `Pending Payment` / `Reconciling Order`; Item: `Awaiting Payment Capture`; `DuplicatePaymentGuardBanner` displayed. |
| **Captured, Awaiting Submission** | `ListingOrder.status = "CAPTURED"`, `ListingItem.status = "PAID"`, `ListingPeriod.status = "READY"` | Badge: `Captured · Paid`; Item: `Payment Confirmed · Ready to Submit`; Primary button: `Submit Paid Listings for Approval` (`POST /api/payments/[id]/submit`). |
| **Submitted to Moderation** | `ListingItem.status = "SUBMITTED"`, `ListingSubmission.status = "PENDING_MODERATION"` | Item: `Submitted for Admin Approval`; Period: `30 days live from admin publication`. |
| **Active Live Period** | `ListingPeriod.status = "ACTIVE"`, `expiresAt` set (+30 days) | Displays exact `Visible until <IST timestamp>` in `ListingPaymentDetail` and `PropertyExpiryBadge` in inventory. |
| **Revoked (Refunded)** | `ListingOrder.status = "REFUNDED" | "PARTIALLY_REFUNDED"`, `ListingPeriod.status = "REVOKED"`, `ListingItem.status = "REFUNDED"` | Item: `Allocation Revoked (Refunded)`; Period: `Visibility period revoked`. |

- Frontend state never activates entitlements; every transition is verified server-side via MongoDB transactions (`withMongoTransaction`) and Razorpay API checks.

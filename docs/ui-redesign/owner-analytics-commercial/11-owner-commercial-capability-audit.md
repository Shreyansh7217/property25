# 11 — Owner Commercial Capability Audit

**Phase:** Super Master Prompt 39 of 50  
**Audited Modules:** `src/modules/listing-payments/rules.ts`, `src/modules/listing-payments/service.ts`, `src/modules/billing/rollout-gate.ts`, `src/app/dashboard/owner/payments/page.tsx`, `src/app/dashboard/owner/listing-checkout/page.tsx`.

## 1. Authoritative Commercial Capabilities Active for `OWNER` Role

| Commercial Product | Status | Authoritative Fee (`rules.ts`) | Duration / Limit | Checkout Route |
| --- | --- | --- | --- | --- |
| Self-Owner Draft Creation | **ACTIVE (Free)** | `₹0.00` | Unlimited drafts up to `ownerMaxDraftListings` (default `25`) | `/post-property` |
| Self-Owner New Listing Publication | **ACTIVE** | **`₹99.00`** (`9900` paise) | 30 days live visibility upon moderation approval; max `1` property per order | `/dashboard/owner/listing-checkout` |
| Self-Owner 30-Day Listing Renewal | **ACTIVE** | **`₹149.00`** (`14900` paise) | Extends active/paused/expired listing by 30 days without losing enquiries/media | `/dashboard/owner/listing-checkout?renew=[id]` |
| Verified Payment Acknowledgements | **ACTIVE** | Included | Downloadable per `CAPTURED` order (clearly disclosed as non-GST payment acknowledgement) | `/api/payments/[id]/receipt` |

## 2. Commercial Modules Audited & Confirmed Hard-Locked / Unavailable

| Capability | Rollout Gate / Code Reference | Owner Dashboard Treatment |
| --- | --- | --- |
| Featured Listings / Sponsored Boosts (`BE-09`) | `advertisement_management` = `IN_DEVELOPMENT` (`rollout-gate.ts`) | Honest availability notice on `/dashboard/owner/payments`; zero fake boost buttons |
| Owner Subscription / Membership Tiers | `subscriptions_management` = `IN_DEVELOPMENT` (`rollout-gate.ts`) | Not fabricated; transparent pay-per-listing `₹99`/`₹149` pricing displayed |
| Owner Wallet / Prepaid Credits | Not present in Prisma schema or services | Not fabricated |
| Paid Promotion Attribution | Not tracked in `PropertyAnalyticsDaily` | Not fabricated |
| Broker ₹25 Multi-Listing Offer | Restricted strictly to `BROKER` (`rules.ts:133`) | Isolated 100% from owner screens; zero `₹25` strings on owner workspace |

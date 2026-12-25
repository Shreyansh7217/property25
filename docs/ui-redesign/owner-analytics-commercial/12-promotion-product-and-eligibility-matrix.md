# 12 — Promotion Product & Eligibility Matrix

**Audit Source:** `src/modules/billing/rollout-gate.ts`, `src/modules/listing-payments/rules.ts`, `src/app/dashboard/owner/payments/page.tsx`.

| Product / Visibility Action | Backend Operational? | Eligible Property Statuses | Owner Price | Eligibility Enforcement |
| --- | --- | --- | --- | --- |
| Standard 30-Day Owner Listing | **YES** | `DRAFT`, `REJECTED`, `CHANGES_REQUESTED` | `₹99.00` (`9900` paise) | Server quote & `listing-payments/service.ts` ownership + validation check |
| 30-Day Visibility Renewal | **YES** | `ACTIVE`, `PAUSED`, `UNDER_OFFER`, `EXPIRED`, `REJECTED`, `CHANGES_REQUESTED`, `DRAFT` | `₹149.00` (`14900` paise) | Server quote + existing `ListingPayment` order reconciliation |
| Featured Listing Badge / Homepage Slot | **NO** (Hard-locked `IN_DEVELOPMENT`) | N/A | N/A | Blocked server-side by `rollout-gate.ts`; UI discloses unavailability honestly |
| Spotlight / Priority Search Boost | **NO** (Hard-locked `IN_DEVELOPMENT`) | N/A | N/A | Blocked server-side; UI displays zero fake boost tiers or timers |
| Verified Owner Package / Add-On | **NO** (Not implemented) | N/A | N/A | Standard free owner email verification & moderation review remain authoritative |

## Why Zero Fake Promotion Cards Were Created

Fabricating promotion SKUs, boost multipliers ("3× more views"), or checkout buttons that fail or lead nowhere violates marketplace trust and commercial compliance. Instead, `/dashboard/owner/payments` includes a calm, transparent **Promotions & Featured Placement** informational card confirming that paid boosts and wallets are not currently active for individual owners and that all approved listings appear cleanly in organic search.

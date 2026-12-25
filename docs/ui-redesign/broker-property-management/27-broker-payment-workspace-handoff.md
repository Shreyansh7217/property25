# 27 — Broker Payment Workspace Handoff (Prompt 33 Preparation)

**Prepared For:** Super Master Prompt 33/50 — Ultra-Premium Broker Payments, Transaction History, Existing Wallet/Credits/Membership Plans, ₹25 Listing Pack Offer, Payment Checkout, Invoices, Receipts & Commercial Entitlement Management.  
**Audit Grounding:** Inspected actual production files under `src/app/dashboard/broker/`, `src/components/broker/`, `src/modules/listing-payments/`, and `src/app/api/payments/` + `src/app/api/billing/`.

---

## 1. Verified Existing Payment Routes & Components

| Route | Existing Implementation | Current UI State / Prompt 33 Upgrade Priority |
|---|---|---|
| `/dashboard/broker/listing-checkout` | `src/app/dashboard/broker/listing-checkout/page.tsx` → `src/components/broker/listing-checkout.tsx` | **High Priority:** Renders eligible broker draft/renewal selection and Razorpay checkout trigger (`?renew=<propertyId>` pre-selection linked directly from Phase 32 `PropertyExpiryBadge` and `PropertyRowActionMenu`). Needs full Phase 29–32 token & commercial checkout polish while preserving exact Razorpay order creation & HMAC verification. |
| `/dashboard/broker/payments` | `src/app/dashboard/broker/payments/page.tsx` → `src/components/broker/listing-payment-history.tsx` | **High Priority:** Currently uses legacy `#6B1D2F` hardcoded styling and basic list layout. Upgrade to Attio/Stripe-grade transaction ledger with status filters (`CAPTURED`, `FAILED`, `PENDING`, `CREATING`, `REFUNDED`, `PARTIALLY_REFUNDED`), search, itemized property breakdowns, and receipt links. |
| `/dashboard/broker/payments/[id]` | `src/app/dashboard/broker/payments/[id]/page.tsx` | **High Priority:** Individual payment order & receipt detail page (linked from Phase 32 `PropertyRowActionMenu` → `View Payment Receipt`). Upgrade to clean printable Stripe-grade commercial receipt preserving real Razorpay IDs, item lines, and refund disclosures. |
| `/dashboard/broker/payment-success` | `src/app/dashboard/broker/payment-success/page.tsx` | **Medium Priority:** Post-Razorpay capture confirmation page; ensure honest messaging that payment activates entitlement while listing publication still requires moderation approval where applicable. |
| `/dashboard/broker/payment-failed` | `src/app/dashboard/broker/payment-failed/page.tsx` | **Medium Priority:** Payment failure recovery surface with safe retry flow back to `/dashboard/broker/listing-checkout` without duplicate charging. |

---

## 2. Verified Backend Pricing, ₹25 Offer & Payment Rules (`src/modules/listing-payments/rules.ts` & `service.ts`)

**DO NOT change prices, minimum quantities, currencies, or providers:**
- **Payment Provider:** **Razorpay** (`razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`).
- **Cryptographic Verification:** `verifyRazorpayCheckoutSignatureHmac` (checkout callback) and `verifyRazorpayWebhookSignatureHmac` (webhook); `assertCapturedPayment` enforces `CAPTURED` state and zero refund mismatch.
- **Actual Broker Listing Pricing (`LISTING_FEES`):**
  - **Initial Broker Pack:** **`₹25 / listing`** (`2500 paise`), minimum **`5` properties** (`BROKER_MINIMUM_PROPERTIES = 5` → **`₹125` minimum pack**), maximum `100` properties per checkout, **`30` days live duration** (`LISTING_DAYS = 30`).
  - **Broker Renewal:** **`₹49 / listing`** (`4900 paise`), minimum `1` property, maximum `100` properties, **`30` days visibility extension**.
- **Actual Owner Listing Pricing (Reference — separate Owner dashboard scope):**
  - **Owner Initial:** `₹99 / listing` (`9900 paise`), exactly `1` property, `30` days.
  - **Owner Renewal:** `₹149 / listing` (`14900 paise`), exactly `1` property, `30` days.
- **Order / Payment Statuses Verified:** `CAPTURED`, `FAILED`, `PENDING`, `CREATING`, `REFUNDED`, `PARTIALLY_REFUNDED`.
- **Related Billing APIs Audited:** `/api/payments/*`, `/api/billing/*`, `/api/billing/subscriptions`, `/api/admin/listing-payments`, `/api/admin/billing/*`.

---

## 3. Existing Capabilities vs. Limitations to Verify in Prompt 33

Before rendering any wallet, credits, membership plan, GST invoice PDF, or lead-pack UI in Prompt 33, inspect:
- `src/app/api/billing/subscriptions/` and Prisma billing models to verify which subscription/membership endpoints are live for brokers vs. admin-only plan definitions.
- Whether any broker wallet balance or prepaid lead-credit ledger exists in Prisma schema (if absent, **do not fabricate** fake wallet balances, fake GSTIN invoices, or fake ₹25 lead-credit unlocks — distinguish clearly between the verified **₹25/listing broker publication pack** and any existing lead-access/registration offer rules).
- Refund controls: inspect whether brokers can only *view* refund statuses (`REFUNDED`, `PARTIALLY_REFUNDED`) issued by admins or initiate refund requests.

---

## 4. Reusable Components Ready for Prompt 33

Prompt 33 can directly import and reuse without inventing parallel primitives:
- `BrokerDashboardShell` (`src/components/broker/broker-shell.tsx`)
- `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `WorkspaceSectionCard` (`src/components/broker/broker-dashboard-primitives.tsx`)
- `formatPaymentEntitlementLabel`, `formatPropertyPriceSummary`, `formatPropertyDateIst` (`src/components/broker/broker-property-primitives.tsx`)
- `formatCrmTimestampIst` (`src/lib/crm/ist-calendar.ts`)
- Scoped portal pattern: `className="property25-theme property25-broker-shell ..."` on every Radix `Dialog`, `AlertDialog`, `Sheet`, `Popover`, and `DropdownMenu`.

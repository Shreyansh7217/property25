# 14 — Existing ₹25 Offer Integration in Lead CRM (Prompt 30 / Phase 7)

## Verified ₹25 Offer Rules Preserved (`src/modules/listing-payments/rules.ts`)
- **Offer Purpose:** Broker **listing publication batch pack** — **₹25 per new listing** (`LISTING_FEES.BROKER.initial = 2500` paise), **minimum 5 listings** (`BROKER_MINIMUM_PROPERTIES = 5` → ₹125 minimum pack), **30-day live window** (`LISTING_DAYS = 30`), **₹49 per listing renewal** (`LISTING_FEES.BROKER.renewal = 4900` paise).
- **Honest Boundaries Enforced (Section 58):**
  - Does **NOT** imply ₹25 buys an individual lead.
  - Does **NOT** promise unlimited or guaranteed leads.
  - Does **NOT** claim ₹25 is a recurring subscription.
  - Does **NOT** auto-register, auto-collect consent, or auto-charge brokers.

## Contextual Integration Inside Lead CRM
1. **Sidebar & Global Header Quick Create (Prompt 29 Shell):** Always provides 1-click access to `Listing Checkout (₹25)` (`/dashboard/broker/listing-checkout`) and `Payment History` (`/dashboard/broker/payments`).
2. **Zero-Leads Empty State (`/dashboard/broker/leads`):** When a broker has zero leads and no active filters, `BrokerLeadsConsole` renders a calm, helpful **`₹25 Listing Pack Checkout`** secondary CTA alongside **`Manage Shared Inventory`** with exact, honest copy:
   *"Property25 delivers direct buyer enquiries on your published listings. Publish 5+ listings at ₹25/listing for 30 days to start receiving buyer leads."*
3. **Zero Backend Mutation:** All existing Razorpay order creation, webhook verification, and listing entitlement rules remain 100% untouched (`tests/listing-payments-database.test.ts` 63/63 PASS).

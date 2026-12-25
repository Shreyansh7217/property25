# 15 — Existing Payment & ₹25 Offer Integration (Prompt 29 / Phase 7)

## Verified Commercial Rules (`src/modules/listing-payments/rules.ts`)
Every single pricing rule shown in `BrokerOfferSummaryCard` comes verbatim from production billing code:
- **Initial Broker Listing Fee:** `LISTING_FEES.BROKER.initial = 2500` paise (**₹25 per new listing**).
- **Minimum Batch Size:** `BROKER_MINIMUM_PROPERTIES = 5` (**minimum ₹125** per new listing checkout batch).
- **Live Visibility Duration:** `LISTING_DAYS = 30` (**30 days** active marketplace period).
- **Renewal Fee:** `LISTING_FEES.BROKER.renewal = 4900` paise (**₹49 per listing**, 1–100 properties).
- **Moderation Governance:** Captured payment unlocks batch submission into the Property25 moderation queue; payment never auto-approves or bypasses admin verification (`recordBrokerSubmission`).

## `BrokerOfferSummaryCard` Design & Data Wiring
- Located in [broker-dashboard-primitives.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-dashboard-primitives.tsx) and rendered in both the **New Broker Onboarding** and **Populated Overview** layouts.
- **Restrained Commercial Tone:** Uses a calm `#F8F4EA` warm header strip, crisp `₹25 / 30 days` numeral tile, transparent rule summary, and zero manipulative urgency, fake countdown timers, or fabricated lead guarantees.
- **Live Draft Awareness:** Displays the broker's real `summary.draftListings` count (`"2 drafts in workspace"`) when greater than zero.
- **Real Order History (`listingPaymentHistory`):**
  - Loaded in parallel on [page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/page.tsx) and passed cleanly into `BrokerOverviewView`.
  - Lists up to 4 recent orders with listing count, `BrokerStatusBadge` (`Paid`, `Pending`, `Failed`, `Refunded`), Indian Rupee formatted total (`₹125`, `₹250`), and direct click-through to `/dashboard/broker/payments/${payment.id}`.
- **Direct Actions:** `Open Listing Checkout` (`/dashboard/broker/listing-checkout`) and `Payment History` (`/dashboard/broker/payments`).

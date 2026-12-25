# 17 — Existing Listing Expiry, Renewal & Promotion

## 1. Real Listing Expiry Classification (`classifyPropertyExpiry`)

Only properties carrying an authoritative server `expiresAt` timestamp display an expiry badge (`PropertyExpiryBadge`) — expiry dates are never fabricated:
- **`EXPIRED` (`diffMs <= 0`):** Destructive red pill (`Expired`) with tooltip showing exact IST expiry timestamp.
- **`EXPIRING_SOON` (`1–7 days remaining`):** Amber warning pill (`Expires in Nd`) drawing immediate broker attention before visibility lapses.
- **`ACTIVE` (`> 7 days remaining`):** Neutral warm pill (`Live (Nd left)`).

---

## 2. Existing Broker Renewal & ₹25 Pack Integration

Audited directly against `src/modules/listing-payments/rules.ts`:
- **Initial Broker Listing Pack:** `₹25/listing` (`2500 paise`), minimum `5` properties (`₹125`), maximum `100` properties, `30` days live visibility (`LISTING_DAYS = 30`). Accessible from inventory header (`₹25 Listing Checkout`) and empty state (`/dashboard/broker/listing-checkout`).
- **Broker Listing Renewal:** `₹49/listing` (`4900 paise`), minimum `1` property, maximum `100` properties, `30` days extension. Linked directly from `PropertyExpiryBadge` (`Renew ₹49`) and `PropertyRowActionMenu` (`Renew Visibility (₹49)`) to `/dashboard/broker/listing-checkout?renew=<propertyId>`.
- **Payment Receipt Access:** Any listing with a linked `paymentOrderId` exposes `View Payment Receipt` directly to `/dashboard/broker/payments/<paymentOrderId>`.

---

## 3. Paid Promotions / Featured Boosts (Unsupported — Honestly Omitted)

No paid "Featured Boost", "Spotlight", or "Premium Top-Rank" promotion product exists in Property25's billing engine. No fake promotion buttons, boost upsells, or fabricated impressions multipliers were added.

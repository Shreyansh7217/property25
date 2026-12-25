# 26 — Financial Accuracy Test Results

**Test Files Verified:**
- `tests/phase33-broker-commercial-workspace.test.tsx` (`8/8` PASS)
- `tests/listing-payments-rules.test.ts` (100% PASS)
- `tests/listing-payments-database.test.ts` (`63/63` PASS — full MongoDB + Razorpay HMAC/webhook/reconciliation/refund/entitlement integration)

---

## Independently Verified Financial Test Matrix

| Financial Assertion | Independent Expected Value | Actual Output | Result |
|---|---|---|---|
| `formatInrExactPaise(2500)` | `"₹25.00"` (`"25 rupees INR"`) | `"₹25.00"` (`"25 rupees INR"`) | **PASS** |
| `formatInrExactPaise(12500)` | `"₹125.00"` | `"₹125.00"` | **PASS** |
| `formatInrExactPaise(125000)` | `"₹1,250.00"` | `"₹1,250.00"` | **PASS** |
| `formatInrExactPaise(1250000)` | `"₹12,500.00"` | `"₹12,500.00"` | **PASS** |
| `formatInrExactPaise(12500000)` | `"₹1,25,000.00"` | `"₹1,25,000.00"` | **PASS** |
| `formatInrExactPaise(2599)` | `"₹25.99"` (`"25 rupees and 99 paise INR"`) | `"₹25.99"` | **PASS** |
| `formatInrExactPaise(-4900)` | `"-₹49.00"` | `"-₹49.00"` | **PASS** |
| `formatInrExactPaise(5000, "USD")` | `"USD 50.00"` | `"USD 50.00"` | **PASS** |
| `calculateListingPrice(5, 2500, 1800)` | Subtotal `12500`, Tax `2250`, Total `14750` (`"₹147.50"`) | `12500` / `2250` / `14750` (`"₹147.50"`) | **PASS** |
| Paginated summary honesty (`total = 42 > 20`) | Displays `"Captured (This Page)"`, never misrepresents slice as lifetime spend | `"Captured (This Page)"` | **PASS** |
| Incomplete batch validation guard | `Pay ₹125.00 via Razorpay` remains `disabled` | `disabled = true` | **PASS** |
| Uncertain `PENDING` receipt guard | `Download Payment Acknowledgement` omitted + `DuplicatePaymentGuardBanner` shown | Verified | **PASS** |
| `REFUNDED` entitlement revocation | Displays `"Visibility period revoked"` + `"Allocation Revoked (Refunded)"` | Verified | **PASS** |
| Razorpay HMAC signature & capture enforcement (`listing-payments-database.test.ts`) | Rejects invalid HMAC, mismatched amount/currency, duplicate allocations, and replays | `63/63` PASS | **PASS** |

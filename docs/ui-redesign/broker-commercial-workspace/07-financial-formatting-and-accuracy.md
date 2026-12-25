# 07 — Financial Formatting & Accuracy

## 1. Integer Minor-Unit Formatting (`formatInrExactPaise`)

Implemented in `src/components/broker/broker-commercial-primitives.tsx` and re-exported as `inr` from `src/components/broker/listing-checkout.tsx`:

- **Zero Floating-Point Money Math:** Operates strictly on integer minor units (`paise`), computing `whole = Math.trunc(Math.abs(safe) / 100)` and `minor = Math.abs(safe) % 100`, formatting `whole` via `Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 })` and zero-padding `minor` to 2 digits.
- **Exact Values Only:** Never abbreviates checkout, transaction, refund, or receipt amounts to Lakh or Crore notation.

| Input Paise | Currency | `formatted` | `accessibleFull` |
|---|---|---|---|
| `2500` | `INR` | `₹25.00` | `25 rupees INR` |
| `12500` | `INR` | `₹125.00` | `125 rupees INR` |
| `125000` | `INR` | `₹1,250.00` | `1,250 rupees INR` |
| `1250000` | `INR` | `₹12,500.00` | `12,500 rupees INR` |
| `12500000` | `INR` | `₹1,25,000.00` | `1,25,000 rupees INR` |
| `14750` | `INR` | `₹147.50` | `147 rupees and 50 paise INR` |
| `-4900` | `INR` | `-₹49.00` | `Minus 49 rupees INR` |
| `5000` | `USD` | `USD 50.00` | `50.00 USD` |

---

## 2. Server-Calculated Tax & Pricing Authority

- `calculateListingPrice(count, unitAmountPaise, taxBasisPoints)` uses `BigInt` half-up rounding (`(BigInt(subtotalPaise) * BigInt(taxBasisPoints) + 5000n) / 10000n`).
- Frontend strictly renders server `quote.subtotalPaise`, `quote.taxPaise`, `pricing.taxLabel`, and `quote.totalPaise` without arbitrary frontend GST calculations.

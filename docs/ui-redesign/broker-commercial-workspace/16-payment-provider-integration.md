# 16 — Payment Provider Integration (Razorpay)

## 1. Preserved Razorpay Integration Architecture

- **Provider:** **Razorpay** (`razorpay` Node SDK on server + `https://checkout.razorpay.com/v1/checkout.js` lazy-loaded on demand ONLY when the user clicks Pay on `/listing-checkout`, never on unrelated dashboard routes).
- **Zero Custom Credential Collection:** Property25 never renders custom card number, CVV, expiry, or UPI PIN inputs. All UPI, Debit/Credit Card, Net Banking, and supported wallet interactions execute exclusively inside Razorpay's hosted checkout modal (`theme: { color: "#6B0F29" }`).
- **Gateway Guardrails (`gateway()` in `service.ts`):**
  - Requires `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` strictly server-side (`503 PAYMENTS_NOT_CONFIGURED` if absent).
  - Enforces `LIVE_MODE_BLOCKED` guard against accidental live-mode activation.
  - Verifies remote order `amount === quote.totalPaise` and `currency === "INR"` before transitioning `CREATING` → `PENDING`.
- **Callback Routing:**
  - `handler` → transitions UI to `VERIFYING_PAYMENT` → `POST /api/payments/verify` → routes to `/dashboard/broker/payment-success?order=<id>` only after server verification succeeds (or `/dashboard/broker/payments/<id>` on verification error).
  - `payment.failed` → routes to `/dashboard/broker/payment-failed?order=<id>`.
  - `modal.ondismiss` → routes to `/dashboard/broker/payments/<id>` (NEVER falsely marks order cancelled or failed; allows user to check status safely!).

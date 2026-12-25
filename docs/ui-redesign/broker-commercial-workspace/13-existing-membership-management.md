# 13 — Existing Membership & Subscription Management (Rollout Audit)

## 1. Audit Verdict: Rollout-Locked in Production (`rollout-gate.ts`)

- A full subscription/plans backend (`src/modules/billing/checkout-and-subscription.ts`, `plan-service.ts`, `/dashboard/billing`, `/api/billing/plans`, `/api/billing/subscriptions/[id]/cancel`) exists in the codebase **strictly behind `isMonetizationFeatureEnabled("subscriptions_management")`**.
- In production (`NODE_ENV === "production"` or `PUBLIC_LAUNCH_MODE=true`), `rollout-gate.ts` enforces a hard lockout so `/dashboard/billing` returns **`404 Not Found`** (verified live via `next start`).
- The public `/pricing` page explicitly presents the active transactional pricing (**Broker ₹25/listing min 5, ₹49 renewal; Self Owner ₹99, ₹149 renewal**) and renders `PricingCatalogView` only when `subscriptions_management` is enabled.

---

## 2. Preservation & Honesty Enforcement

- `src/modules/billing/rollout-gate.ts` was left 100% untouched.
- No fake "Free / Pro / Enterprise" broker membership tiers, fake renewal dates, or unbacked subscription cancellation buttons were fabricated on `/dashboard/broker/payments`.

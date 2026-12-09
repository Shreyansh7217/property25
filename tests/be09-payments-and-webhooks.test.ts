import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
  computeHmacSha256Hex,
  getRazorpayConfigStatus,
  verifyRazorpayCheckoutSignatureHmac,
  verifyRazorpayWebhookSignatureHmac,
} from "@/modules/billing/razorpay-adapter";
import {
  assertValidPurchaseTransition,
  isQualifyingPaidStatus,
  resolvePurchaseTransition,
} from "@/modules/billing/state-machine";
import {
  assertPurchaseAccess,
  initiateCheckoutOrder,
  processRazorpayWebhook,
  verifyCheckoutPayment,
} from "@/modules/billing/checkout-and-subscription";
import {
  assertMonetizationFeatureEnabled,
  isMonetizationFeatureEnabled,
} from "@/modules/billing/rollout-gate";
import { BillingRolloutLockedError } from "@/modules/billing/errors";
import { initiateCheckoutSchema } from "@/validations/billing";
import type { AuthorizationActor } from "@/lib/auth/session";
import { POST as razorpayWebhookPost } from "@/app/api/webhooks/razorpay/route";
import { POST as checkoutPost } from "@/app/api/billing/checkout/route";
import { POST as testSimulatePost } from "@/app/api/billing/checkout/test-simulate/route";
import { GET as publicPlansGet } from "@/app/api/billing/plans/route";

const ownerActor: AuthorizationActor = {
  userId: "user_owner_1",
  roles: ["OWNER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "OWNER",
};

const orgAAdmin: AuthorizationActor = {
  userId: "user_org_a",
  roles: ["AGENCY_ADMIN"],
  organizations: [{ organizationId: "org_a", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "AGENCY_ADMIN",
};

const orgBAdmin: AuthorizationActor = {
  userId: "user_org_b",
  roles: ["AGENCY_ADMIN"],
  organizations: [{ organizationId: "org_b", role: "OWNER", isActive: true }],
  isAuthenticated: true,
  activeRole: "AGENCY_ADMIN",
};

describe("BE-09 Phase 53 — Payment Gateway, Checkout Security, State Machine & Webhooks", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    delete process.env.TEST_ENABLE_MONETIZATION;
    delete process.env.RAZORPAY_MODE;
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    delete process.env.RAZORPAY_LIVE_MODE_APPROVED;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("1-2. Rejects tampered client-supplied amounts & invalid currencies strictly at schema boundary", () => {
    const tampered = initiateCheckoutSchema.safeParse({
      planCode: "AGENCY_STARTER",
      quantity: 1,
      idempotencyKey: "idem_tamper_001",
      amountPaise: 100, // client trying to tamper price!
    });
    expect(tampered.success).toBe(false);

    const invalidKey = initiateCheckoutSchema.safeParse({
      planCode: "AGENCY_STARTER",
      idempotencyKey: "bad key with spaces!",
    });
    expect(invalidKey.success).toBe(false);

    const valid = initiateCheckoutSchema.safeParse({
      planCode: "AGENCY_STARTER",
      quantity: 2,
      idempotencyKey: "idem_valid_001",
      buyerBillingStateCode: "27",
    });
    expect(valid.success).toBe(true);
  });

  it("3-4. Enforces strict Razorpay Test/Live mode separation and blocks unapproved live credentials", () => {
    const unconfigured = getRazorpayConfigStatus();
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.status).toBe("UNCONFIGURED_BLOCKED");
    expect(unconfigured.liveModeApproved).toBe(false);

    process.env.RAZORPAY_MODE = "live";
    process.env.RAZORPAY_KEY_ID = "rzp_live_1234567890";
    process.env.RAZORPAY_KEY_SECRET = "secret_live_1234567890";
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_live_1234567890";
    const blockedLive = getRazorpayConfigStatus();
    expect(blockedLive.status).toBe("LIVE_MODE_BLOCKED");
    expect(blockedLive.configured).toBe(false);

    process.env.RAZORPAY_MODE = "test";
    process.env.RAZORPAY_KEY_ID = "rzp_test_abcdef123456";
    process.env.RAZORPAY_KEY_SECRET = "test_secret_1234567890";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_whsec_1234567890";
    const testConfigured = getRazorpayConfigStatus();
    expect(testConfigured.status).toBe("TEST_MODE_CONFIGURED");
    expect(testConfigured.configured).toBe(true);
    expect(testConfigured.liveModeApproved).toBe(false);
  });

  it("5-7. Verifies Razorpay Checkout HMAC-SHA256 (order_id|payment_id) & raw-body Webhook signature", () => {
    const keySecret = "test_rzp_key_secret_987654";
    const orderId = "order_DBJOWzybf0sJbb";
    const paymentId = "pay_29QQoUBi66xm2f";
    const validCheckoutSig = computeHmacSha256Hex(`${orderId}|${paymentId}`, keySecret);

    expect(
      verifyRazorpayCheckoutSignatureHmac({
        orderId,
        paymentId,
        signature: validCheckoutSig,
        keySecret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayCheckoutSignatureHmac({
        orderId,
        paymentId: "pay_tampered_id",
        signature: validCheckoutSig,
        keySecret,
      })
    ).toBe(false);

    const webhookSecret = "test_rzp_wh_secret_123456";
    const rawBody = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: paymentId, order_id: orderId, amount: 49900 } } },
    });
    const validWhSig = computeHmacSha256Hex(rawBody, webhookSecret);

    expect(
      verifyRazorpayWebhookSignatureHmac({
        rawBody,
        signatureHeader: validWhSig,
        webhookSecret,
      })
    ).toBe(true);

    // Mutating even 1 whitespace byte invalidates raw-body HMAC signature!
    expect(
      verifyRazorpayWebhookSignatureHmac({
        rawBody: `${rawBody} `,
        signatureHeader: validWhSig,
        webhookSecret,
      })
    ).toBe(false);

    expect(
      verifyRazorpayWebhookSignatureHmac({
        rawBody,
        signatureHeader: "forged_signature_hex",
        webhookSecret,
      })
    ).toBe(false);
  });

  it("8-12. Enforces strict Payment State Machine: AUTHORIZED != PAID and handles out-of-order webhooks safely", () => {
    expect(isQualifyingPaidStatus("AUTHORIZED")).toBe(false);
    expect(isQualifyingPaidStatus("PENDING_PAYMENT")).toBe(false);
    expect(isQualifyingPaidStatus("PAID")).toBe(true);

    expect(assertValidPurchaseTransition("PENDING_PAYMENT", "AUTHORIZED")).toBe("AUTHORIZED");
    expect(assertValidPurchaseTransition("AUTHORIZED", "PAID")).toBe("PAID");
    expect(assertValidPurchaseTransition("PAID", "PARTIALLY_REFUNDED")).toBe("PARTIALLY_REFUNDED");
    expect(assertValidPurchaseTransition("PARTIALLY_REFUNDED", "REFUNDED")).toBe("REFUNDED");

    // Out-of-order webhook: payment.authorized arriving AFTER payment.captured MUST be ignored safely!
    const outOfOrder = resolvePurchaseTransition("PAID", "AUTHORIZED");
    expect(outOfOrder.outcome).toBe("IGNORE_OUT_OF_ORDER");
    expect(outOfOrder.nextStatus).toBe("PAID");

    // Out-of-order payment.failed arriving AFTER payment.captured MUST NOT downgrade PAID!
    const lateFailed = resolvePurchaseTransition("PAID", "FAILED");
    expect(lateFailed.outcome).toBe("IGNORE_OUT_OF_ORDER");
    expect(lateFailed.nextStatus).toBe("PAID");

    // Duplicate payment.captured webhook is a safe NOOP_SAME
    const dupCapture = resolvePurchaseTransition("PAID", "PAID");
    expect(dupCapture.outcome).toBe("NOOP_SAME");

    // Invalid jump: CANCELLED -> PAID must fail with conflict error!
    expect(() => assertValidPurchaseTransition("CANCELLED", "PAID")).toThrowError(
      /Invalid payment state transition/
    );
  });

  it("13-14. Strictly blocks cross-organization and cross-user billing purchase access", () => {
    // Org A admin can access Org A purchase
    expect(() =>
      assertPurchaseAccess(orgAAdmin, {
        purchaserUserId: "user_org_a",
        organizationId: "org_a",
      })
    ).not.toThrow();

    // Org B admin MUST be blocked from Org A purchase
    expect(() =>
      assertPurchaseAccess(orgBAdmin, {
        purchaserUserId: "user_org_a",
        organizationId: "org_a",
      })
    ).toThrowError(/Cross-organization billing access is forbidden/);

    // Individual owner cannot read another user's purchase
    expect(() =>
      assertPurchaseAccess(ownerActor, {
        purchaserUserId: "user_other_99",
        organizationId: null,
      })
    ).toThrowError(/do not have access/);
  });

  it("15-20. Enforces mandatory Feature Lock on all payment APIs, webhooks & simulator in Public Launch Mode", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    process.env.TEST_ENABLE_MONETIZATION = "true"; // MUST STILL FAIL CLOSED when launch mode is true!

    expect(await isMonetizationFeatureEnabled("payments_and_checkout")).toBe(false);
    expect(await isMonetizationFeatureEnabled("subscriptions_management")).toBe(false);
    expect(await isMonetizationFeatureEnabled("advertisement_management")).toBe(false);

    await expect(
      assertMonetizationFeatureEnabled("payments_and_checkout")
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);

    await expect(
      initiateCheckoutOrder(ownerActor, {
        planCode: "ANY_PLAN",
        idempotencyKey: "idem_locked_001",
      })
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);

    await expect(
      verifyCheckoutPayment(ownerActor, {
        purchaseId: "pur_1234",
        razorpayOrderId: "order_123456",
        razorpayPaymentId: "pay_123456",
        razorpaySignature: "a".repeat(64),
      })
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);

    await expect(
      processRazorpayWebhook({ rawBody: "{}", signatureHeader: "bad" })
    ).rejects.toBeInstanceOf(BillingRolloutLockedError);

    // HTTP route handlers fail closed in locked mode
    const plansRes = await publicPlansGet(new Request("http://localhost:3005/api/billing/plans"));
    expect(plansRes.status).toBe(403);

    const whRes = await razorpayWebhookPost(
      new Request("http://localhost:3005/api/webhooks/razorpay", {
        method: "POST",
        body: "{}",
      })
    );
    expect(whRes.status).toBe(403);

    const chkRes = await checkoutPost(
      new Request("http://localhost:3005/api/billing/checkout", {
        method: "POST",
        headers: {
          origin: "http://localhost:3005",
          "content-type": "application/json",
        },
        body: JSON.stringify({ planCode: "TEST", idempotencyKey: "idem_12345678" }),
      })
    );
    expect(chkRes.status).toBe(403);

    // Test simulator route permanently returns 404 when locked!
    const simRes = await testSimulatePost(
      new Request("http://localhost:3005/api/billing/checkout/test-simulate", {
        method: "POST",
        headers: { origin: "http://localhost:3005", "content-type": "application/json" },
        body: JSON.stringify({ purchaseId: "pur_1234", outcome: "CAPTURED" }),
      })
    );
    expect(simRes.status).toBe(404);
  });
});

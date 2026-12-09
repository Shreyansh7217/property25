import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { BillingGatewayError, BillingValidationError } from "@/modules/billing/errors";

/**
 * property25 — Official Razorpay REST API v1 Payment Gateway Adapter
 * (BE-09 Phases 16, 17, 18, 22, 23, 30).
 *
 * Implements verified Razorpay v1 specs using native Node `fetch` + `crypto`:
 * - Orders API: `POST /v1/orders`, `GET /v1/orders/{id}` (amounts strictly in integer paise)
 * - Payments API: `GET /v1/payments/{id}`
 * - Checkout Signature Verification: HMAC-SHA256(`${order_id}|${payment_id}`, key_secret)
 * - Webhook Signature Verification: HMAC-SHA256(rawBody, webhook_secret) vs `X-Razorpay-Signature`
 * - Refunds API: `POST /v1/payments/{id}/refund` with `X-Refund-Idempotency`, `GET /v1/refunds/{id}`
 * - Subscriptions API: `POST /v1/subscriptions`, `POST /v1/subscriptions/{id}/cancel`
 *
 * SECURITY GUARANTEES:
 * - Strictly backend-only (no `NEXT_PUBLIC_` secret keys!).
 * - Hard-blocks `live` mode unless `RAZORPAY_LIVE_MODE_APPROVED === "true"` AND `rzp_live_` keys.
 * - Never invents credentials or logs secrets.
 * - Supports deterministic isolated test simulation ONLY in non-production test environments
 *   (`LSF_TEST_GATEWAY_SIMULATOR === "true"` or explicit unit-test adapter injection).
 */

export type RazorpayMode = "test" | "live";

export interface RazorpayConfigStatus {
  provider: "RAZORPAY";
  configured: boolean;
  mode: RazorpayMode;
  status:
    | "UNCONFIGURED_BLOCKED"
    | "TEST_MODE_CONFIGURED"
    | "TEST_SIMULATOR_ONLY"
    | "LIVE_MODE_BLOCKED"
    | "LIVE_MODE_CONFIGURED";
  keyIdPrefix: string | null;
  hasKeySecret: boolean;
  hasWebhookSecret: boolean;
  liveModeApproved: boolean;
  message: string;
}

export interface CreateGatewayOrderInput {
  amountPaise: number;
  currency: "INR";
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  orderId: string;
  amountPaise: number;
  currency: string;
  receipt: string;
  status: "created" | "attempted" | "paid";
  publicKeyId: string | null;
  testMode: boolean;
}

export interface GatewayPaymentResult {
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  paymentId: string;
  orderId: string | null;
  amountPaise: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string | null;
  captured: boolean;
  errorDescription: string | null;
}

export interface CreateGatewayRefundInput {
  paymentId: string;
  amountPaise: number;
  idempotencyKey: string;
  notes?: Record<string, string>;
}

export interface GatewayRefundResult {
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  refundId: string;
  paymentId: string;
  amountPaise: number;
  currency: string;
  status: "pending" | "processed" | "failed";
}

export interface CreateGatewaySubscriptionInput {
  providerPlanId: string;
  totalCount: number;
  notes?: Record<string, string>;
}

export interface GatewaySubscriptionResult {
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  subscriptionId: string;
  status: string;
}

export interface PaymentGatewayAdapter {
  readonly providerName: "RAZORPAY" | "TEST_SIMULATOR";
  getConfigStatus(): RazorpayConfigStatus;
  createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult>;
  fetchOrder(orderId: string): Promise<GatewayOrderResult>;
  fetchPayment(paymentId: string): Promise<GatewayPaymentResult>;
  verifyCheckoutSignature(params: {
    orderId: string;
    paymentId: string;
    signature: string;
  }): boolean;
  verifyWebhookSignature(rawBody: string | Buffer, signatureHeader: string | null): boolean;
  createRefund(input: CreateGatewayRefundInput): Promise<GatewayRefundResult>;
  fetchRefund(refundId: string): Promise<GatewayRefundResult>;
  createSubscription(input: CreateGatewaySubscriptionInput): Promise<GatewaySubscriptionResult>;
  cancelSubscription(providerSubscriptionId: string, cancelAtCycleEnd: boolean): Promise<GatewaySubscriptionResult>;
}

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

export function isTestGatewaySimulatorEnabled(): boolean {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  ) {
    return false;
  }
  return process.env.LSF_TEST_GATEWAY_SIMULATOR === "true";
}

export function getRazorpayConfigStatus(): RazorpayConfigStatus {
  const modeRaw = (process.env.RAZORPAY_MODE ?? "test").trim().toLowerCase();
  const mode: RazorpayMode = modeRaw === "live" ? "live" : "test";
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? "";
  const liveApproved = process.env.RAZORPAY_LIVE_MODE_APPROVED === "true";

  const keyPrefix = keyId ? `${keyId.slice(0, 9)}***` : null;

  if (mode === "live") {
    if (!liveApproved || !keyId.startsWith("rzp_live_") || !keySecret || !webhookSecret) {
      return {
        provider: "RAZORPAY",
        configured: false,
        mode: "live",
        status: "LIVE_MODE_BLOCKED",
        keyIdPrefix: keyPrefix,
        hasKeySecret: Boolean(keySecret),
        hasWebhookSecret: Boolean(webhookSecret),
        liveModeApproved: liveApproved,
        message:
          "Razorpay live mode is strictly blocked until explicit live approval, verified rzp_live_ credentials, and webhook secret are configured.",
      };
    }
    return {
      provider: "RAZORPAY",
      configured: true,
      mode: "live",
      status: "LIVE_MODE_CONFIGURED",
      keyIdPrefix: keyPrefix,
      hasKeySecret: true,
      hasWebhookSecret: true,
      liveModeApproved: true,
      message: "Razorpay live credentials configured.",
    };
  }

  if (keyId.startsWith("rzp_test_") && keySecret.length >= 12) {
    return {
      provider: "RAZORPAY",
      configured: true,
      mode: "test",
      status: "TEST_MODE_CONFIGURED",
      keyIdPrefix: keyPrefix,
      hasKeySecret: true,
      hasWebhookSecret: webhookSecret.length >= 12,
      liveModeApproved: false,
      message: "Razorpay Test Mode credentials configured (live mode disabled).",
    };
  }

  if (isTestGatewaySimulatorEnabled()) {
    return {
      provider: "RAZORPAY",
      configured: true,
      mode: "test",
      status: "TEST_SIMULATOR_ONLY",
      keyIdPrefix: "rzp_test_sim",
      hasKeySecret: true,
      hasWebhookSecret: true,
      liveModeApproved: false,
      message:
        "Isolated non-production Razorpay Test Simulator active for automated QA. Real Razorpay test keys are not configured.",
    };
  }

  return {
    provider: "RAZORPAY",
    configured: false,
    mode: "test",
    status: "UNCONFIGURED_BLOCKED",
    keyIdPrefix: keyPrefix,
    hasKeySecret: Boolean(keySecret),
    hasWebhookSecret: Boolean(webhookSecret),
    liveModeApproved: false,
    message:
      "BLOCKED — REQUIRES MERCHANT CREDENTIALS: Set RAZORPAY_KEY_ID (rzp_test_*), RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET for Razorpay Test Mode.",
  };
}

export function computeHmacSha256Hex(payload: string | Buffer, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function constantTimeHexEquals(expectedHex: string, receivedHex: string): boolean {
  const a = Buffer.from(expectedHex.trim().toLowerCase(), "utf8");
  const b = Buffer.from(receivedHex.trim().toLowerCase(), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyRazorpayCheckoutSignatureHmac(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  if (!params.orderId || !params.paymentId || !params.signature || !params.keySecret) {
    return false;
  }
  const expected = computeHmacSha256Hex(
    `${params.orderId}|${params.paymentId}`,
    params.keySecret
  );
  return constantTimeHexEquals(expected, params.signature);
}

export function verifyRazorpayWebhookSignatureHmac(params: {
  rawBody: string | Buffer;
  signatureHeader: string | null | undefined;
  webhookSecret: string;
}): boolean {
  if (!params.signatureHeader || !params.webhookSecret) return false;
  const expected = computeHmacSha256Hex(params.rawBody, params.webhookSecret);
  return constantTimeHexEquals(expected, params.signatureHeader);
}

const SIMULATOR_TEST_KEY_SECRET = "lsf_isolated_test_razorpay_key_secret_2026";
const SIMULATOR_TEST_WEBHOOK_SECRET = "lsf_isolated_test_razorpay_webhook_secret_2026";

export function getActiveRazorpaySigningSecrets(): {
  keyId: string | null;
  keySecret: string | null;
  webhookSecret: string | null;
  isSimulator: boolean;
} {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || null;
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || null;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null;

  if (keyId && keySecret) {
    return {
      keyId,
      keySecret,
      webhookSecret,
      isSimulator: false,
    };
  }

  if (isTestGatewaySimulatorEnabled()) {
    return {
      keyId: "rzp_test_lsf_isolated_sim",
      keySecret: process.env.LSF_TEST_GATEWAY_KEY_SECRET || SIMULATOR_TEST_KEY_SECRET,
      webhookSecret:
        process.env.LSF_TEST_GATEWAY_WEBHOOK_SECRET || SIMULATOR_TEST_WEBHOOK_SECRET,
      isSimulator: true,
    };
  }

  return {
    keyId: null,
    keySecret: null,
    webhookSecret: webhookSecret,
    isSimulator: false,
  };
}

class RazorpayGatewayAdapter implements PaymentGatewayAdapter {
  readonly providerName = "RAZORPAY" as const;

  getConfigStatus(): RazorpayConfigStatus {
    return getRazorpayConfigStatus();
  }

  private assertLiveGuardAndCredentials(): {
    keyId: string;
    keySecret: string;
    isSimulator: boolean;
  } {
    const status = getRazorpayConfigStatus();
    if (status.status === "LIVE_MODE_BLOCKED") {
      throw new BillingGatewayError(
        status.message,
        "RAZORPAY_LIVE_MODE_BLOCKED",
        503
      );
    }

    const secrets = getActiveRazorpaySigningSecrets();
    if (!secrets.keyId || !secrets.keySecret) {
      throw new BillingGatewayError(
        "Razorpay Test Mode credentials are not configured (BLOCKED — REQUIRES MERCHANT CREDENTIALS).",
        "RAZORPAY_CREDENTIALS_MISSING",
        503
      );
    }

    return {
      keyId: secrets.keyId,
      keySecret: secrets.keySecret,
      isSimulator: secrets.isSimulator,
    };
  }

  private async requestRazorpay<T>(
    method: "GET" | "POST",
    path: string,
    body?: Record<string, unknown>,
    extraHeaders?: Record<string, string>
  ): Promise<T> {
    const { keyId, keySecret } = this.assertLiveGuardAndCredentials();
    const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`, "utf8").toString("base64")}`;

    const res = await fetch(`${RAZORPAY_API_BASE}${path}`, {
      method,
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = data.error as { description?: string; code?: string } | undefined;
      throw new BillingGatewayError(
        errObj?.description ?? `Razorpay API returned HTTP ${res.status}.`,
        errObj?.code ?? "RAZORPAY_API_ERROR",
        res.status >= 500 ? 502 : 400
      );
    }

    return data as T;
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult> {
    if (!Number.isInteger(input.amountPaise) || input.amountPaise < 100) {
      throw new BillingValidationError(
        "Order amount must be an integer in paise (>= 100 paise / INR 1.00)."
      );
    }
    if (input.currency !== "INR") {
      throw new BillingValidationError("Only INR currency is supported.");
    }

    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      const orderId = `order_sim_${randomBytes(6).toString("hex")}`;
      return {
        provider: "TEST_SIMULATOR",
        orderId,
        amountPaise: input.amountPaise,
        currency: input.currency,
        receipt: input.receipt,
        status: "created",
        publicKeyId: creds.keyId,
        testMode: true,
      };
    }

    const raw = await this.requestRazorpay<{
      id: string;
      amount: number;
      currency: string;
      receipt: string;
      status: "created" | "attempted" | "paid";
    }>("POST", "/orders", {
      amount: input.amountPaise,
      currency: input.currency,
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
    });

    return {
      provider: "RAZORPAY",
      orderId: raw.id,
      amountPaise: raw.amount,
      currency: raw.currency,
      receipt: raw.receipt,
      status: raw.status,
      publicKeyId: creds.keyId,
      testMode: creds.keyId.startsWith("rzp_test_"),
    };
  }

  async fetchOrder(orderId: string): Promise<GatewayOrderResult> {
    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      return {
        provider: "TEST_SIMULATOR",
        orderId,
        amountPaise: 0,
        currency: "INR",
        receipt: orderId,
        status: "created",
        publicKeyId: creds.keyId,
        testMode: true,
      };
    }

    const raw = await this.requestRazorpay<{
      id: string;
      amount: number;
      currency: string;
      receipt: string;
      status: "created" | "attempted" | "paid";
    }>("GET", `/orders/${encodeURIComponent(orderId)}`);

    return {
      provider: "RAZORPAY",
      orderId: raw.id,
      amountPaise: raw.amount,
      currency: raw.currency,
      receipt: raw.receipt,
      status: raw.status,
      publicKeyId: creds.keyId,
      testMode: creds.keyId.startsWith("rzp_test_"),
    };
  }

  async fetchPayment(paymentId: string): Promise<GatewayPaymentResult> {
    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      const isAuthorizedOnly = paymentId.includes("_auth_");
      const isFailed = paymentId.includes("_fail_");
      return {
        provider: "TEST_SIMULATOR",
        paymentId,
        orderId: null,
        amountPaise: 0,
        currency: "INR",
        status: isFailed ? "failed" : isAuthorizedOnly ? "authorized" : "captured",
        method: "upi",
        captured: !isFailed && !isAuthorizedOnly,
        errorDescription: isFailed ? "Simulated test card decline." : null,
      };
    }

    const raw = await this.requestRazorpay<{
      id: string;
      order_id?: string | null;
      amount: number;
      currency: string;
      status: "created" | "authorized" | "captured" | "refunded" | "failed";
      method?: string | null;
      captured?: boolean;
      error_description?: string | null;
    }>("GET", `/payments/${encodeURIComponent(paymentId)}`);

    return {
      provider: "RAZORPAY",
      paymentId: raw.id,
      orderId: raw.order_id ?? null,
      amountPaise: raw.amount,
      currency: raw.currency,
      status: raw.status,
      method: raw.method ?? null,
      captured: Boolean(raw.captured) || raw.status === "captured",
      errorDescription: raw.error_description ?? null,
    };
  }

  verifyCheckoutSignature(params: {
    orderId: string;
    paymentId: string;
    signature: string;
  }): boolean {
    const secrets = getActiveRazorpaySigningSecrets();
    if (!secrets.keySecret) return false;
    return verifyRazorpayCheckoutSignatureHmac({
      ...params,
      keySecret: secrets.keySecret,
    });
  }

  verifyWebhookSignature(rawBody: string | Buffer, signatureHeader: string | null): boolean {
    const secrets = getActiveRazorpaySigningSecrets();
    if (!secrets.webhookSecret) return false;
    return verifyRazorpayWebhookSignatureHmac({
      rawBody,
      signatureHeader,
      webhookSecret: secrets.webhookSecret,
    });
  }

  async createRefund(input: CreateGatewayRefundInput): Promise<GatewayRefundResult> {
    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      return {
        provider: "TEST_SIMULATOR",
        refundId: `rfnd_sim_${randomBytes(6).toString("hex")}`,
        paymentId: input.paymentId,
        amountPaise: input.amountPaise,
        currency: "INR",
        status: "processed",
      };
    }

    const raw = await this.requestRazorpay<{
      id: string;
      payment_id: string;
      amount: number;
      currency: string;
      status: "pending" | "processed" | "failed";
    }>(
      "POST",
      `/payments/${encodeURIComponent(input.paymentId)}/refund`,
      {
        amount: input.amountPaise,
        speed: "normal",
        notes: input.notes ?? {},
      },
      { "X-Refund-Idempotency": input.idempotencyKey }
    );

    return {
      provider: "RAZORPAY",
      refundId: raw.id,
      paymentId: raw.payment_id,
      amountPaise: raw.amount,
      currency: raw.currency,
      status: raw.status,
    };
  }

  async fetchRefund(refundId: string): Promise<GatewayRefundResult> {
    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      return {
        provider: "TEST_SIMULATOR",
        refundId,
        paymentId: "pay_sim",
        amountPaise: 0,
        currency: "INR",
        status: "processed",
      };
    }

    const raw = await this.requestRazorpay<{
      id: string;
      payment_id: string;
      amount: number;
      currency: string;
      status: "pending" | "processed" | "failed";
    }>("GET", `/refunds/${encodeURIComponent(refundId)}`);

    return {
      provider: "RAZORPAY",
      refundId: raw.id,
      paymentId: raw.payment_id,
      amountPaise: raw.amount,
      currency: raw.currency,
      status: raw.status,
    };
  }

  async createSubscription(
    input: CreateGatewaySubscriptionInput
  ): Promise<GatewaySubscriptionResult> {
    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      return {
        provider: "TEST_SIMULATOR",
        subscriptionId: `sub_sim_${randomBytes(6).toString("hex")}`,
        status: "created",
      };
    }

    const raw = await this.requestRazorpay<{ id: string; status: string }>(
      "POST",
      "/subscriptions",
      {
        plan_id: input.providerPlanId,
        total_count: input.totalCount,
        customer_notify: 0,
        notes: input.notes ?? {},
      }
    );

    return {
      provider: "RAZORPAY",
      subscriptionId: raw.id,
      status: raw.status,
    };
  }

  async cancelSubscription(
    providerSubscriptionId: string,
    cancelAtCycleEnd: boolean
  ): Promise<GatewaySubscriptionResult> {
    const creds = this.assertLiveGuardAndCredentials();
    if (creds.isSimulator) {
      return {
        provider: "TEST_SIMULATOR",
        subscriptionId: providerSubscriptionId,
        status: "cancelled",
      };
    }

    const raw = await this.requestRazorpay<{ id: string; status: string }>(
      "POST",
      `/subscriptions/${encodeURIComponent(providerSubscriptionId)}/cancel`,
      { cancel_at_cycle_end: cancelAtCycleEnd ? 1 : 0 }
    );

    return {
      provider: "RAZORPAY",
      subscriptionId: raw.id,
      status: raw.status,
    };
  }
}

let activeAdapterOverride: PaymentGatewayAdapter | null = null;
const defaultRazorpayAdapter = new RazorpayGatewayAdapter();

export function getPaymentGatewayAdapter(): PaymentGatewayAdapter {
  return activeAdapterOverride ?? defaultRazorpayAdapter;
}

/**
 * Strictly test-only injection hook for unit/integration tests.
 */
export function setPaymentGatewayAdapterForTests(
  adapter: PaymentGatewayAdapter | null
): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Gateway adapter overrides are forbidden in production.");
  }
  activeAdapterOverride = adapter;
}

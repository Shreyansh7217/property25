import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { billingErrorResponse } from "@/modules/billing/errors";
import {
  getAuthorizedPurchaseDetail,
  verifyCheckoutPayment,
} from "@/modules/billing/checkout-and-subscription";
import {
  computeHmacSha256Hex,
  getActiveRazorpaySigningSecrets,
  isTestGatewaySimulatorEnabled,
} from "@/modules/billing/razorpay-adapter";

export const dynamic = "force-dynamic";

const simulateSchema = z
  .object({
    purchaseId: z.string().trim().min(4).max(80),
    outcome: z.enum(["CAPTURED", "AUTHORIZED_ONLY", "FAILED"]).default("CAPTURED"),
  })
  .strict();

/**
 * STRICTLY NON-PRODUCTION ISOLATED TEST-MODE CHECKOUT HELPER.
 * Permanently returns HTTP 404 in production or public launch mode.
 * Allows isolated Playwright QA to complete a real HMAC-SHA256 signed test payment
 * without exposing any backend signing secret to the browser!
 */
export async function POST(request: Request) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    isPublicLaunchMode() ||
    !isTestGatewaySimulatorEnabled()
  ) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = simulateSchema.parse(await readJsonBody(request, 8_000));
    const detail = await getAuthorizedPurchaseDetail(actor, body.purchaseId);

    const orderId = detail.purchase.providerOrderId;
    const secrets = getActiveRazorpaySigningSecrets();
    if (!orderId || !secrets.keySecret) {
      return NextResponse.json(
        { error: "TEST_SIMULATOR_UNAVAILABLE", message: "No order ID or test simulator secret available." },
        { status: 400 }
      );
    }

    const suffix = randomBytes(5).toString("hex");
    const paymentId =
      body.outcome === "FAILED"
        ? `pay_sim_fail_${suffix}`
        : body.outcome === "AUTHORIZED_ONLY"
          ? `pay_sim_auth_${suffix}`
          : `pay_sim_cap_${suffix}`;

    const signature = computeHmacSha256Hex(
      `${orderId}|${paymentId}`,
      secrets.keySecret
    );

    const result = await verifyCheckoutPayment(actor, {
      purchaseId: detail.purchase.id,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

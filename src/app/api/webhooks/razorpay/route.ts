import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { processListingWebhook } from "@/modules/listing-payments/service";
import { ListingPaymentError } from "@/modules/listing-payments/rules";
import { NextResponse } from "next/server";
import { billingErrorResponse } from "@/modules/billing/errors";
import { processRazorpayWebhook } from "@/modules/billing/checkout-and-subscription";

export const dynamic = "force-dynamic";

/**
 * Phase 22 & 23 — Authoritative Razorpay Webhook Endpoint
 * Reads exact raw request text BEFORE JSON parsing so HMAC-SHA256 verification
 * against `X-Razorpay-Signature` matches Razorpay's official byte-exact spec.
 * Strictly feature-gated (returns 403 FEATURE_LOCKED in current public launch mode).
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature");
    const eventIdHeader = request.headers.get("x-razorpay-event-id");

    if (!isPublicLaunchMode() && await processListingWebhook(rawBody, signatureHeader, eventIdHeader)) {
      return NextResponse.json({ received: true }, { headers: { "Cache-Control": "no-store" } });
    }
    const result = await processRazorpayWebhook({
      rawBody,
      signatureHeader,
      eventIdHeader,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ListingPaymentError) return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
    return billingErrorResponse(error);
  }
}

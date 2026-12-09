import { NextResponse } from "next/server";
import { processPartnerWebhookCallback } from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

/**
 * Phase 31 — Signed Lender Partner Callback Endpoint.
 * Reads exact raw text body BEFORE JSON parsing to authenticate
 * `X-LSF-Partner-Signature` HMAC-SHA256 in constant time.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ partnerCode: string }> }
) {
  try {
    const { partnerCode } = await context.params;
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-lsf-partner-signature");

    const result = await processPartnerWebhookCallback({
      partnerCode,
      rawBody,
      signatureHeader,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

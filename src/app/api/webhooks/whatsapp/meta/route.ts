import { NextResponse } from "next/server";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import { verifyMetaWebhookHandshake } from "@/modules/whatsapp-ai/meta-policy-and-pricing";
import { assertWhatsappAiModuleEnabled } from "@/modules/whatsapp-ai/rollout-gate";
import { processMetaWhatsappWebhookEvent } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

/**
 * Phase 07 — Official Meta WhatsApp Cloud API Webhook Verification Handshake.
 */
export async function GET(request: Request) {
  try {
    assertWhatsappAiModuleEnabled("Meta WhatsApp Webhook Verification");
    const sp = new URL(request.url).searchParams;
    const res = verifyMetaWebhookHandshake({
      mode: sp.get("hub.mode"),
      verifyToken: sp.get("hub.verify_token"),
      challenge: sp.get("hub.challenge"),
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "WEBHOOK_VERIFICATION_FAILED", message: res.error },
        { status: res.status, headers: { "Cache-Control": "no-store" } }
      );
    }
    return new NextResponse(res.challenge, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

/**
 * Phase 08 & 09 — Official Meta WhatsApp Cloud API Signed Inbound & Status Webhook.
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get("x-hub-signature-256");
    const result = await processMetaWhatsappWebhookEvent({
      rawBody,
      signatureHeader: sig,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

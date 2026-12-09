import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { verifyWhatsappWebhookSignature } from "@/modules/crm/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const configuredToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();

  if (mode === "subscribe" && configuredToken && token === configuredToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "WhatsApp webhook verification failed." }, { status: 403 });
}

interface MetaWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        statuses?: Array<{
          id?: string;
          status?: string;
          errors?: Array<{ title?: string; message?: string }>;
        }>;
      };
    }>;
  }>;
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyWhatsappWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid WhatsApp webhook signature." }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, updated: 0 }, { status: 200 });
  }

  let parsed: MetaWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let updated = 0;
  for (const entry of parsed.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const st of change.value?.statuses ?? []) {
        if (!st.id) continue;
        const mappedStatus = st.status === "failed" ? "FAILED" : st.status === "delivered" || st.status === "read" ? "SENT" : undefined;
        if (!mappedStatus) continue;

        const errorText =
          st.status === "failed"
            ? st.errors?.[0]?.message ?? st.errors?.[0]?.title ?? "WhatsApp delivery failed."
            : null;

        const res = await prisma.notificationOutboxEvent.updateMany({
          where: { channel: "WHATSAPP", providerMessageId: st.id },
          data: {
            status: mappedStatus,
            lastError: errorText,
            providerResponse: st as unknown as object,
            processedAt: new Date(),
          },
        });
        updated += res.count;
      }
    }
  }

  return NextResponse.json({ ok: true, updated }, { status: 200 });
}

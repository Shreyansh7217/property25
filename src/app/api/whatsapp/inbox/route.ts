import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import { listAuthorizedInboxConversations } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const conversations = await listAuthorizedInboxConversations(
      await getCurrentActor()
    );
    return NextResponse.json(
      { conversations },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

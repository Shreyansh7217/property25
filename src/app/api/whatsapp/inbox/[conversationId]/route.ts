import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import {
  getAuthorizedConversationThread,
  mutateConversationAction,
  sendAuthorizedOutboundReply,
} from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await context.params;
    const thread = await getAuthorizedConversationThread(
      await getCurrentActor(),
      conversationId
    );
    return NextResponse.json(thread, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    assertSameOrigin(request);
    const { conversationId } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const result = await sendAuthorizedOutboundReply(
      await getCurrentActor(),
      conversationId,
      body
    );
    return NextResponse.json(result, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    assertSameOrigin(request);
    const { conversationId } = await context.params;
    const body = await readJsonBody(request, 12_000);
    const conversation = await mutateConversationAction(
      await getCurrentActor(),
      conversationId,
      body
    );
    return NextResponse.json(
      { conversation },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

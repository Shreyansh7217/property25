import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { WhatsappTemplateModel } from "@/models/WhatsappAiCrm";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import { assertWhatsappAiAdminAccess } from "@/modules/whatsapp-ai/rollout-gate";
import { createWhatsappTemplateDraft } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    assertWhatsappAiAdminAccess(await getCurrentActor(), "WhatsApp Templates");
    await connectToMongoDB();
    const templates = await WhatsappTemplateModel.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return NextResponse.json(
      { templates },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 12_000);
    const template = await createWhatsappTemplateDraft(
      await getCurrentActor(),
      body
    );
    return NextResponse.json(
      { template },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

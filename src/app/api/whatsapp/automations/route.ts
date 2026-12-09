import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { WhatsappAutomationRuleModel } from "@/models/WhatsappAiCrm";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import { assertWhatsappAiAdminAccess } from "@/modules/whatsapp-ai/rollout-gate";
import { createAutomationRuleDraft } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    assertWhatsappAiAdminAccess(await getCurrentActor(), "WhatsApp Automations");
    await connectToMongoDB();
    const rules = await WhatsappAutomationRuleModel.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return NextResponse.json(
      { rules },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 16_000);
    const rule = await createAutomationRuleDraft(await getCurrentActor(), body);
    return NextResponse.json(
      { rule },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

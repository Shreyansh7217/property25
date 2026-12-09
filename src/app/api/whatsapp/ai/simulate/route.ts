import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { runGroundedAiPropertyAssistant } from "@/modules/whatsapp-ai/ai-property-assistant";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import { assertWhatsappAiAgentAuthenticated } from "@/modules/whatsapp-ai/rollout-gate";
import { aiSimulatorRequestSchema } from "@/validations/whatsapp-ai";

export const dynamic = "force-dynamic";

/**
 * Phase 44 — Test-Only Multilingual Grounded AI Property Assistant Simulator.
 * Never sends real WhatsApp messages or creates production customer leads.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertWhatsappAiAgentAuthenticated(
      await getCurrentActor(),
      "AI Property Assistant Simulator"
    );
    const body = await readJsonBody(request, 12_000);
    const parsed = aiSimulatorRequestSchema.parse(body);
    const simulation = await runGroundedAiPropertyAssistant(parsed);
    return NextResponse.json(simulation, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

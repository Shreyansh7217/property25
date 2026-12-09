import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { whatsappAiErrorResponse } from "@/modules/whatsapp-ai/errors";
import { getSuperAdminCommunicationOverview } from "@/modules/whatsapp-ai/whatsapp-inbox-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getSuperAdminCommunicationOverview(
      await getCurrentActor()
    );
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return whatsappAiErrorResponse(error);
  }
}

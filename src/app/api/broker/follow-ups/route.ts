import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listBrokerFollowUpsWorkspace } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listBrokerFollowUpsWorkspace(await getCurrentActor());
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

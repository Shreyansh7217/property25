import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { listEarlyAccessLeads, updateEarlyAccessLead } from "@/modules/accounts/early-access";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const data = await listEarlyAccessLeads(await getCurrentActor(), new URL(request.url).searchParams);
    return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = z.object({ id: z.string().trim().min(1).max(120), update: z.unknown() }).strict().parse(await readJsonBody(request, 5000));
    const lead = await updateEarlyAccessLead(actor, body.id, body.update);
    return NextResponse.json({ lead }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

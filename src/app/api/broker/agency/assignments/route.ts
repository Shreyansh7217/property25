import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  assignAgencyPropertyToAgent,
  getBrokerAgencyContext,
  listAgencyPropertyAssignments,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const data = await listAgencyPropertyAssignments(
      await getCurrentActor(),
      url.searchParams.get("agencyId") ?? undefined
    );
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJsonBody(request, 16_000)) as { agencyId?: string };
    const actor = await getCurrentActor();
    const ctx = await getBrokerAgencyContext(actor, body.agencyId);
    if (!ctx) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "No active agency found." },
        { status: 404 }
      );
    }
    const { agencyId: _omit, ...payload } = body;
    void _omit;
    const result = await assignAgencyPropertyToAgent(actor, ctx.id, payload);
    revalidatePath("/dashboard/broker");
    revalidatePath("/dashboard/broker/properties");
    revalidatePath("/dashboard/broker/agency/assignments");
    revalidatePath(`/dashboard/broker/properties/${result.propertyId}`);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

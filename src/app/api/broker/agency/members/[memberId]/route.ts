import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getBrokerAgencyContext,
  updateAgencyMember,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ memberId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { memberId } = await context.params;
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
    const result = await updateAgencyMember(actor, ctx.id, memberId, payload);
    revalidatePath("/dashboard/broker/agency/team");
    revalidatePath("/dashboard/broker/agency/assignments");
    revalidatePath("/dashboard/broker/properties");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

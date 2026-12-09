import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getBrokerAgencyContext,
  revokeAgencyInvitation,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ invitationId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { invitationId } = await context.params;
    const actor = await getCurrentActor();
    const ctx = await getBrokerAgencyContext(actor);
    if (!ctx) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "No active agency found." },
        { status: 404 }
      );
    }
    const result = await revokeAgencyInvitation(actor, ctx.id, invitationId);
    revalidatePath("/dashboard/broker/agency/team");
    revalidatePath("/dashboard/broker/agency/invitations");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

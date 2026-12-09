import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getBrokerAgencyContext,
  inviteAgencyMember,
  listIncomingInvitationsForActor,
} from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const incoming = await listIncomingInvitationsForActor(await getCurrentActor());
    return NextResponse.json(
      { incoming },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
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
        { error: "NOT_FOUND", message: "Create an agency before inviting agents." },
        { status: 404 }
      );
    }
    const { agencyId: _omit, ...payload } = body;
    void _omit;
    const origin = new URL(request.url).origin;
    const invitation = await inviteAgencyMember(actor, ctx.id, payload, origin);
    revalidatePath("/dashboard/broker/agency/team");
    revalidatePath("/dashboard/broker/agency/invitations");
    return NextResponse.json(invitation, { status: 201 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

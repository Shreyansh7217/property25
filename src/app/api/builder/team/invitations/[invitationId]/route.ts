import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { revokeBuilderTeamInvitation } from "@/modules/builder/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ invitationId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { invitationId } = await context.params;
    const result = await revokeBuilderTeamInvitation(await getCurrentActor(), invitationId);
    revalidatePath("/dashboard/builder/team");
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

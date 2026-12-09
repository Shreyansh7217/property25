import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { updateBuilderTeamMember } from "@/modules/builder/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ memberId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { memberId } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const result = await updateBuilderTeamMember(await getCurrentActor(), memberId, body);
    revalidatePath("/dashboard/builder/team");
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

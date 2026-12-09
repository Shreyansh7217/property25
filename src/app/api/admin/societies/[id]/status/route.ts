import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { transitionAdminSocietyStatus } from "@/modules/societies/service";
import { societyErrorResponse } from "@/lib/societies/http";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = await request.json();
    const society = await transitionAdminSocietyStatus(actor, id, body);
    return NextResponse.json(
      { society },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return societyErrorResponse(error);
  }
}

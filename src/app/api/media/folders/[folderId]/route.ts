import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { updateMediaFolder } from "@/modules/media/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ folderId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { folderId } = await context.params;
    const body = await request.json().catch(() => null);
    const data = await updateMediaFolder(actor, folderId, body);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { folderId } = await context.params;
    const data = await updateMediaFolder(actor, folderId, { archive: true });
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

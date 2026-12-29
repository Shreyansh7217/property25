import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { readJsonBody } from "@/lib/auth/http";
import { removeSavedPropertyForUser, updateSavedPropertyNote } from "@/modules/properties/saved-property-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ propertyId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { propertyId } = await context.params;
    const result = await removeSavedPropertyForUser(
      await getCurrentActor(),
      propertyId
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

/** Changes the private note on a saved property. */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { propertyId } = await context.params;
    const result = await updateSavedPropertyNote(await getCurrentActor(), propertyId, await readJsonBody(request, 4_000));
    return NextResponse.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

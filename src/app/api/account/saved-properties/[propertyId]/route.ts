import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { removeSavedPropertyForUser } from "@/modules/properties/saved-property-service";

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

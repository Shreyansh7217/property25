import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { transitionAdminPropertyStatus } from "@/modules/properties/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const updated = await transitionAdminPropertyStatus(
      await getCurrentActor(),
      id,
      body
    );
    revalidatePropertySurfaces({ propertyId: id });
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

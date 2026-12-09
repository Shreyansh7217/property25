import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { executeOwnerPropertyStatusAction } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const updated = await executeOwnerPropertyStatusAction(
      await getCurrentActor(),
      id,
      body
    );

    revalidatePropertySurfaces({ propertyId: id, slug: updated.slug });
    revalidatePath("/dashboard/owner/properties");
    revalidatePath("/dashboard/broker/properties");
    revalidatePath("/dashboard/builder/properties");

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

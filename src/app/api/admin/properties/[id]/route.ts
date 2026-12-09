import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getAdminPropertyDetail } from "@/modules/properties/admin-service";
import {
  getAdminPropertyInspectorDetail,
  updateAdminPropertyMetadata,
} from "@/modules/properties/admin-detail-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope");
    const actor = await getCurrentActor();

    const detail =
      scope === "inspector"
        ? await getAdminPropertyInspectorDetail(actor, id)
        : await getAdminPropertyDetail(actor, id);

    return NextResponse.json(detail, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 32_000);
    const updated = await updateAdminPropertyMetadata(
      await getCurrentActor(),
      id,
      body
    );

    revalidatePropertySurfaces({
      propertyId: id,
      slug: updated.property.slug,
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

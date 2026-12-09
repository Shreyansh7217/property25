import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getEditablePropertyDraft,
  saveOrSubmitPropertyListing,
} from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const draft = await getEditablePropertyDraft(await getCurrentActor(), id);
    return NextResponse.json(
      { property: draft },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const raw = await readJsonBody(request, 128_000);
    const body =
      raw && typeof raw === "object" && !Array.isArray(raw)
        ? { ...(raw as Record<string, unknown>), id }
        : { id };

    const saved = await saveOrSubmitPropertyListing(await getCurrentActor(), body);
    revalidatePropertySurfaces({ propertyId: id, slug: saved.slug });
    revalidatePath("/dashboard/owner/properties");
    revalidatePath("/dashboard/broker/properties");
    revalidatePath("/dashboard/builder/properties");
    return NextResponse.json(saved, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

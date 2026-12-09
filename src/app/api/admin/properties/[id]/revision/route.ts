import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { decideAdminPropertyRevision } from "@/modules/properties/admin-detail-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const actor = await getCurrentActor();
    if (!actor.isAuthenticated) {
      return NextResponse.json(
        { error: "UNAUTHENTICATED", message: "Sign in to review listing revisions." },
        { status: 401 }
      );
    }
    const body = await readJsonBody(request, 16_000);
    const result = await decideAdminPropertyRevision(actor, id, body);
    revalidatePath("/admin/properties");
    revalidatePath(`/admin/properties/${id}`);
    revalidatePath("/dashboard/owner/properties");
    revalidatePath(`/dashboard/owner/properties/${id}`);
    revalidatePath("/properties");
    revalidatePath("/search");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

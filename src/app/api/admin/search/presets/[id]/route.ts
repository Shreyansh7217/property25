import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  deleteAdminSearchPreset,
  updateAdminSearchPreset,
} from "@/modules/search/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 65_000);
    const updated = await updateAdminSearchPreset(await getCurrentActor(), id, body);
    revalidatePath("/properties");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const result = await deleteAdminSearchPreset(await getCurrentActor(), id);
    revalidatePath("/properties");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

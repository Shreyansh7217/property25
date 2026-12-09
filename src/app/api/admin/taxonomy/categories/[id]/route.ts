import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  archiveOrDeleteAdminCategory,
  updateAdminCategory,
} from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 50_000);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const updated = await updateAdminCategory(actor, id, body);
    revalidatePath("/");
    revalidatePath("/properties");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  return PUT(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") === "delete" ? "DELETE" : "ARCHIVE";
    const result = await archiveOrDeleteAdminCategory(actor, id, mode);
    revalidatePath("/");
    revalidatePath("/properties");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

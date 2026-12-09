import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { decideAdminAgencyStatus } from "@/modules/broker/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const result = await decideAdminAgencyStatus(await getCurrentActor(), id, body);
    revalidatePath("/admin/agencies");
    revalidatePath(`/admin/agencies/${id}`);
    revalidatePath("/dashboard/broker");
    revalidatePath("/dashboard/broker/agency");
    revalidatePath("/properties");
    revalidatePath("/search");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

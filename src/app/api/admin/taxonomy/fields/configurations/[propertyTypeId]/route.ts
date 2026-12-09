import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  getAdminPropertyTypeFieldConfig,
  saveAdminPropertyTypeFieldConfig,
} from "@/modules/taxonomy/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ propertyTypeId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getCurrentActor();
    const { propertyTypeId } = await context.params;
    const result = await getAdminPropertyTypeFieldConfig(actor, propertyTypeId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 100_000);
    const actor = await getCurrentActor();
    const { propertyTypeId } = await context.params;
    const updated = await saveAdminPropertyTypeFieldConfig(actor, propertyTypeId, body);
    revalidatePath("/properties");
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

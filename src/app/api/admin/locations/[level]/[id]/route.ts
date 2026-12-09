import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  deleteOrDeactivateAdminLocation,
  updateAdminLocation,
} from "@/modules/locations/service";
import { locationLevelSchema } from "@/validations/locations";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ level: string; id: string }> };

function parseRouteLevel(raw: string) {
  return locationLevelSchema.parse(raw.replace(/-/g, "_").toUpperCase());
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 50_000);
    const actor = await getCurrentActor();
    const { level, id } = await context.params;
    const parsedLevel = parseRouteLevel(level);
    const updated = await updateAdminLocation(actor, parsedLevel, id, body);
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
    const { level, id } = await context.params;
    const parsedLevel = parseRouteLevel(level);
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") === "delete" ? "DELETE" : "DEACTIVATE";
    const result = await deleteOrDeactivateAdminLocation(actor, parsedLevel, id, mode);
    revalidatePath("/");
    revalidatePath("/properties");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

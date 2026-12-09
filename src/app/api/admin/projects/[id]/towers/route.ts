import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { projectAdminErrorResponse } from "@/lib/projects/http";
import {
  createProjectTower,
  updateProjectTower,
} from "@/modules/projects/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = await readJsonBody(request, 32_000);
    const created = await createProjectTower(actor, id, body);
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = (await readJsonBody(request, 32_000)) as Record<string, unknown>;
    const towerId = typeof body.towerId === "string" ? body.towerId : "";
    if (!towerId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "towerId is required for tower update." },
        { status: 400 }
      );
    }
    const { towerId: _omit, ...rest } = body;
    void _omit;
    const updated = await updateProjectTower(actor, id, towerId, rest);
    return NextResponse.json(updated, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

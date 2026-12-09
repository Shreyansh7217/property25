import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { projectAdminErrorResponse } from "@/lib/projects/http";
import {
  createUnitConfiguration,
  updateUnitConfiguration,
} from "@/modules/projects/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = await readJsonBody(request, 32_000);
    const created = await createUnitConfiguration(actor, id, body);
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
    const configurationId =
      typeof body.configurationId === "string" ? body.configurationId : "";
    if (!configurationId) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: "configurationId is required for unit configuration update.",
        },
        { status: 400 }
      );
    }
    const { configurationId: _omit, ...rest } = body;
    void _omit;
    const updated = await updateUnitConfiguration(actor, id, configurationId, rest);
    return NextResponse.json(updated, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

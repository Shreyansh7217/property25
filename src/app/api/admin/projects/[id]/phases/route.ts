import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { projectAdminErrorResponse } from "@/lib/projects/http";
import {
  createProjectPhase,
  updateProjectPhase,
} from "@/modules/projects/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = await readJsonBody(request, 32_000);
    const created = await createProjectPhase(actor, id, body);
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
    const phaseId = typeof body.phaseId === "string" ? body.phaseId : "";
    if (!phaseId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "phaseId is required for phase update." },
        { status: 400 }
      );
    }
    const { phaseId: _omit, ...rest } = body;
    void _omit;
    const updated = await updateProjectPhase(actor, id, phaseId, rest);
    return NextResponse.json(updated, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

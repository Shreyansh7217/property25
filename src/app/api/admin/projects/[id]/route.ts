import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { projectAdminErrorResponse } from "@/lib/projects/http";
import {
  getAdminProjectDetail,
  updateAdminProject,
} from "@/modules/projects/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const detail = await getAdminProjectDetail(actor, id);
    return NextResponse.json(detail, {
      status: 200,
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
    const body = await readJsonBody(request, 128_000);
    const updated = await updateAdminProject(actor, id, body);
    return NextResponse.json(updated, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { projectAdminErrorResponse } from "@/lib/projects/http";
import {
  attachProjectMediaItem,
  unlinkProjectMediaItem,
} from "@/modules/projects/admin-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = (await readJsonBody(request, 32_000)) as Record<string, unknown>;
    const attached = await attachProjectMediaItem(actor, id, {
      ...body,
      mediaKind: "FLOOR_PLAN",
    });
    return NextResponse.json(attached, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const mediaItemId = searchParams.get("mediaItemId")?.trim() || "";
    if (!mediaItemId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "mediaItemId query parameter is required." },
        { status: 400 }
      );
    }
    const result = await unlinkProjectMediaItem(actor, id, mediaItemId);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return projectAdminErrorResponse(error);
  }
}

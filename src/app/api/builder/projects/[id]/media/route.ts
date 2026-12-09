import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  attachBuilderProjectMedia,
  unlinkBuilderProjectMedia,
} from "@/modules/builder/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 24_000);
    const created = await attachBuilderProjectMedia(await getCurrentActor(), id, body);
    revalidatePath(`/dashboard/builder/projects/${id}`);
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const url = new URL(request.url);
    const mediaItemId = url.searchParams.get("mediaItemId");
    if (!mediaItemId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "mediaItemId query parameter is required." },
        { status: 400 }
      );
    }
    const result = await unlinkBuilderProjectMedia(await getCurrentActor(), id, mediaItemId);
    revalidatePath(`/dashboard/builder/projects/${id}`);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  createBuilderUnitConfiguration,
  updateBuilderUnitConfiguration,
} from "@/modules/builder/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 24_000);
    const created = await createBuilderUnitConfiguration(await getCurrentActor(), id, body);
    revalidatePath(`/dashboard/builder/projects/${id}`);
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = (await readJsonBody(request, 24_000)) as {
      configurationId?: string;
      [k: string]: unknown;
    };
    const { configurationId, ...rest } = body;
    if (!configurationId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "configurationId is required." },
        { status: 400 }
      );
    }
    const updated = await updateBuilderUnitConfiguration(
      await getCurrentActor(),
      id,
      configurationId,
      rest
    );
    revalidatePath(`/dashboard/builder/projects/${id}`);
    return NextResponse.json(updated, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

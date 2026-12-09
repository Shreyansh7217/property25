import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsUpdatePageRequestSchema } from "@/validations/cms";
import { cmsErrorResponse } from "@/lib/cms/http";
import { getCmsPageEditor, updateCmsPageDraft } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ pageId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { pageId } = await context.params;
    return NextResponse.json(await getCmsPageEditor(pageId, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const { pageId } = await context.params;
    const body = cmsUpdatePageRequestSchema.parse(await request.json());
    return NextResponse.json(await updateCmsPageDraft(pageId, body.expectedVersion, body.page, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

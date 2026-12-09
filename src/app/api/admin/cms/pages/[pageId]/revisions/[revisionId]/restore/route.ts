import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsErrorResponse } from "@/lib/cms/http";
import { restoreCmsRevision } from "@/modules/cms/service";
import { cmsVersionRequestSchema } from "@/validations/cms";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ pageId: string; revisionId: string }> }) {
  try {
    assertSameOrigin(request);
    const { pageId, revisionId } = await context.params;
    const body = cmsVersionRequestSchema.parse(await request.json());
    return NextResponse.json(await restoreCmsRevision(pageId, revisionId, body.expectedVersion, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

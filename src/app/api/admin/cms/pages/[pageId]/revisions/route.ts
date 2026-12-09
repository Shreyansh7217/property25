import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsErrorResponse } from "@/lib/cms/http";
import { listCmsPageRevisions } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ pageId: string }> }) {
  try {
    const { pageId } = await context.params;
    return NextResponse.json(await listCmsPageRevisions(pageId, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsErrorResponse, parseRequestQuery } from "@/lib/cms/http";
import { createCmsPage, listCmsPages } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return NextResponse.json(await listCmsPages(parseRequestQuery(request), await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const page = await createCmsPage(await request.json(), await getCurrentActor());
    return NextResponse.json(page, { status: 201 });
  } catch (error) { return cmsErrorResponse(error); }
}

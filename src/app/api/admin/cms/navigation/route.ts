import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsErrorResponse } from "@/lib/cms/http";
import { getCmsNavigationDraft, saveCmsNavigation } from "@/modules/cms/service";
import { cmsNavigationSchema, cmsVersionRequestSchema } from "@/validations/cms";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const placement = new URL(request.url).searchParams.get("placement");
    if (placement !== "HEADER" && placement !== "FOOTER") return NextResponse.json({ error: "VALIDATION_ERROR", message: "placement must be HEADER or FOOTER." }, { status: 400 });
    return NextResponse.json(await getCmsNavigationDraft(placement, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const body = cmsVersionRequestSchema.extend({ menu: cmsNavigationSchema }).strict().parse(await request.json());
    return NextResponse.json(await saveCmsNavigation(body.menu, body.expectedVersion, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

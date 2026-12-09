import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { cmsErrorResponse } from "@/lib/cms/http";
import { getCmsSettingsDraft, saveCmsSettings } from "@/modules/cms/service";
import { cmsSettingsSchema, cmsVersionRequestSchema } from "@/validations/cms";

export const dynamic = "force-dynamic";

export async function GET() {
  try { return NextResponse.json(await getCmsSettingsDraft(await getCurrentActor())); }
  catch (error) { return cmsErrorResponse(error); }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const body = cmsVersionRequestSchema.extend({ settings: cmsSettingsSchema }).strict().parse(await request.json());
    return NextResponse.json(await saveCmsSettings(body.settings, body.expectedVersion, await getCurrentActor()));
  } catch (error) { return cmsErrorResponse(error); }
}

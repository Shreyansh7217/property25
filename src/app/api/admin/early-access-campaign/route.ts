import { NextResponse } from "next/server";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { saveEarlyAccessCampaignSettings } from "@/modules/accounts/early-access";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_settings");
    return NextResponse.json(await getEarlyAccessCampaignConfig(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const input = await readJsonBody(request, 8000);
    const settings = await saveEarlyAccessCampaignSettings(await getCurrentActor(), input);
    return NextResponse.json(settings, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

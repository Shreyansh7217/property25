import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import {
  createAdCampaignDraft,
  listAdCampaignsForActor,
} from "@/modules/advertisements/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const campaigns = await listAdCampaignsForActor(await getCurrentActor(), {
      status: url.searchParams.get("status") ?? "ALL",
      organizationId: url.searchParams.get("organizationId") || null,
    });
    return NextResponse.json(
      { campaigns },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 20_000);
    const campaign = await createAdCampaignDraft(await getCurrentActor(), body);
    return NextResponse.json(
      { campaign },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

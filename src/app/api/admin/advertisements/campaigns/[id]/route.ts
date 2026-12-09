import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { reviewOrUpdateAdCampaign } from "@/modules/advertisements/service";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 12_000);
    const campaign = await reviewOrUpdateAdCampaign(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(
      { campaign },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

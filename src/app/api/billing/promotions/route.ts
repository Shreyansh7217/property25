import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { activateFeaturedPromotion } from "@/modules/billing/entitlement-and-quota";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 12_000);
    const promotion = await activateFeaturedPromotion(await getCurrentActor(), body);
    return NextResponse.json(
      { promotion },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

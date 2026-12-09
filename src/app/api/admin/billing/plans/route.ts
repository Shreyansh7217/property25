import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import type { PlanPublicationStatus } from "@/models/Monetization";
import { billingErrorResponse } from "@/modules/billing/errors";
import {
  createCommercialPlanDraft,
  listAdminCommercialPlans,
} from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const status = (url.searchParams.get("status") ?? "ALL") as
      | PlanPublicationStatus
      | "ALL";
    const plans = await listAdminCommercialPlans(await getCurrentActor(), {
      status,
    });
    return NextResponse.json(
      { plans },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 24_000);
    const created = await createCommercialPlanDraft(await getCurrentActor(), body);
    return NextResponse.json(created, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

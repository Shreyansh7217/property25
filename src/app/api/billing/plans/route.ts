import { NextResponse } from "next/server";
import type { CommercialAccountType } from "@/models/Monetization";
import { COMMERCIAL_ACCOUNT_TYPES } from "@/models/Monetization";
import { billingErrorResponse } from "@/modules/billing/errors";
import { listPublicApprovedPlans } from "@/modules/billing/plan-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawAccountType = url.searchParams.get("accountType")?.toUpperCase();
    const accountType = COMMERCIAL_ACCOUNT_TYPES.includes(
      rawAccountType as CommercialAccountType
    )
      ? (rawAccountType as CommercialAccountType)
      : undefined;

    const plans = await listPublicApprovedPlans({ accountType });
    return NextResponse.json(
      { plans },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

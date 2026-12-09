import { NextResponse } from "next/server";
import { billingErrorResponse } from "@/modules/billing/errors";
import { resolveEligibleAdsForSlot } from "@/modules/advertisements/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const slotCode = url.searchParams.get("slotCode")?.trim() || "";
    const items = slotCode
      ? await resolveEligibleAdsForSlot({
          slotCode,
          city: url.searchParams.get("city"),
          category: url.searchParams.get("category"),
          purpose: url.searchParams.get("purpose"),
        })
      : [];
    return NextResponse.json(
      { items },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

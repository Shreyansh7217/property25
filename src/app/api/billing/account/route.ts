import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { getCustomerBillingAccountOverview } from "@/modules/billing/checkout-and-subscription";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const organizationId = url.searchParams.get("organizationId") || null;
    const overview = await getCustomerBillingAccountOverview(
      await getCurrentActor(),
      organizationId
    );
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

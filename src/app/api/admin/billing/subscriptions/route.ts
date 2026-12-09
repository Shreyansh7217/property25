import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { listAdminSubscriptions } from "@/modules/billing/checkout-and-subscription";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const subscriptions = await listAdminSubscriptions(await getCurrentActor(), {
      status: url.searchParams.get("status") ?? "ALL",
      q: url.searchParams.get("q") ?? undefined,
    });
    return NextResponse.json(
      { subscriptions },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

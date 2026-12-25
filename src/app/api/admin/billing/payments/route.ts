import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { listAdminPaymentsAndRefunds } from "@/modules/billing/checkout-and-subscription";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawRange = url.searchParams.get("dateRange") ?? "ALL";
    const dateRange =
      rawRange === "7d" || rawRange === "30d" || rawRange === "90d" ? rawRange : "ALL";

    const result = await listAdminPaymentsAndRefunds(await getCurrentActor(), {
      status: url.searchParams.get("status") ?? "ALL",
      q: url.searchParams.get("q") ?? undefined,
      accountType: url.searchParams.get("accountType") ?? "ALL",
      billingModel: url.searchParams.get("billingModel") ?? "ALL",
      dateRange,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

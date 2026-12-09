import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { runBillingReconciliationReport } from "@/modules/billing/checkout-and-subscription";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const report = await runBillingReconciliationReport(await getCurrentActor());
    return NextResponse.json(report, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

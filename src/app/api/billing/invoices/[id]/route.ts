import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { assertMonetizationFeatureEnabled } from "@/modules/billing/rollout-gate";
import { getAuthorizedInvoiceById } from "@/modules/billing/tax-and-invoice";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertMonetizationFeatureEnabled("payments_and_checkout", "Invoice Access");
    const { id } = await context.params;
    const result = await getAuthorizedInvoiceById(await getCurrentActor(), id);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

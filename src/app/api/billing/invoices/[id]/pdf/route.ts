import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import { assertMonetizationFeatureEnabled } from "@/modules/billing/rollout-gate";
import { generateAuthorizedInvoicePdf } from "@/modules/billing/tax-and-invoice";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertMonetizationFeatureEnabled("payments_and_checkout", "Invoice PDF");
    const { id } = await context.params;
    const { filename, buffer } = await generateAuthorizedInvoicePdf(
      await getCurrentActor(),
      id
    );
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return billingErrorResponse(error);
  }
}

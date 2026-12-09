import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { billingErrorResponse } from "@/modules/billing/errors";
import {
  createRefundRequest,
  reviewAndProcessRefund,
} from "@/modules/billing/checkout-and-subscription";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = (await readJsonBody(request, 12_000)) as Record<string, unknown>;
    const actor = await getCurrentActor();

    if (typeof body.refundId === "string" && typeof body.decision === "string") {
      const updated = await reviewAndProcessRefund(actor, body);
      return NextResponse.json(
        { refund: updated },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const created = await createRefundRequest(actor, body);
    return NextResponse.json(
      { refund: created },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return billingErrorResponse(error);
  }
}

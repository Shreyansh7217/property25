import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import {
  adminUpdateLoanApplication,
  getAuthorizedLoanApplicationDetail,
} from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";
import { assertHomeLoansAdminAccess } from "@/modules/home-loans/rollout-gate";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getCurrentActor();
    assertHomeLoansAdminAccess(actor, "Home Loan Application Detail");
    const { id } = await context.params;
    const detail = await getAuthorizedLoanApplicationDetail(actor, id);
    return NextResponse.json(detail, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const application = await adminUpdateLoanApplication(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(
      { application },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

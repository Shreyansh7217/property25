import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { getAuthorizedLoanApplicationDetail } from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getAuthorizedLoanApplicationDetail(
      await getCurrentActor(),
      id
    );
    return NextResponse.json(detail, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

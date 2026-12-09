import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { listAdminLoanApplications } from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const applications = await listAdminLoanApplications(
      await getCurrentActor(),
      { status: url.searchParams.get("status") ?? "ALL" }
    );
    return NextResponse.json(
      { applications },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

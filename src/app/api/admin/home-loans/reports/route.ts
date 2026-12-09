import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { getHomeLoansOperationalReport } from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const report = await getHomeLoansOperationalReport(await getCurrentActor());
    return NextResponse.json(report, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

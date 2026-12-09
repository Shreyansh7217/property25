import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getBrokerDashboardOverview } from "@/modules/broker/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getBrokerDashboardOverview(await getCurrentActor());
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

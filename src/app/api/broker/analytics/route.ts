import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getBrokerAnalyticsOverview } from "@/modules/broker/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const analytics = await getBrokerAnalyticsOverview(await getCurrentActor(), {
      rangeDays: url.searchParams.get("rangeDays") ?? "30",
    });
    return NextResponse.json(analytics, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

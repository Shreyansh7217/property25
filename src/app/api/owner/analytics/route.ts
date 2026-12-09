import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getOwnerAccountAnalyticsOverview } from "@/modules/properties/analytics-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await getOwnerAccountAnalyticsOverview(await getCurrentActor(), {
      rangeDays: url.searchParams.get("rangeDays") ?? "30",
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getBrokerCrmAnalytics } from "@/modules/crm/lead-crm-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const daysParam = Number(url.searchParams.get("days") ?? "30");
    const rangeDays = Number.isFinite(daysParam) && daysParam > 0 && daysParam <= 365 ? daysParam : 30;
    const result = await getBrokerCrmAnalytics(await getCurrentActor(), rangeDays);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

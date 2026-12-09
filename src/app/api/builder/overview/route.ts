import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getBuilderDashboardOverview } from "@/modules/builder/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getBuilderDashboardOverview(await getCurrentActor());
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

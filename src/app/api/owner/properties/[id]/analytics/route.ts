import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getOwnerPropertyAnalytics } from "@/modules/properties/analytics-service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const analytics = await getOwnerPropertyAnalytics(await getCurrentActor(), id, {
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

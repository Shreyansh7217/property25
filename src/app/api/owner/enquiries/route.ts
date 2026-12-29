import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listOwnerEnquiriesEnhanced } from "@/modules/crm/enquiry-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listOwnerEnquiriesEnhanced(await getCurrentActor(), {
      propertyId: url.searchParams.get("propertyId") ?? undefined,
      status: url.searchParams.get("status") ?? "ALL",
      intent: url.searchParams.get("intent") ?? "ALL",
      q: url.searchParams.get("q") ?? undefined,
      sort: url.searchParams.get("sort") ?? "newest",
      receivedWithinDays: url.searchParams.get("receivedWithinDays") ?? undefined,
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "20",
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

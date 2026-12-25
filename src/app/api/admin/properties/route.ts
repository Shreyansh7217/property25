import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listAdminProperties } from "@/modules/properties/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listAdminProperties(await getCurrentActor(), {
      q: url.searchParams.get("q") || undefined,
      status: url.searchParams.get("status") || "ALL",
      category: url.searchParams.get("category") || "ALL",
      transactionType: url.searchParams.get("transactionType") || "ALL",
      sort: url.searchParams.get("sort") || "updated_desc",
      city: url.searchParams.get("city") || undefined,
      verifiedOnly: url.searchParams.get("verifiedOnly") || "ALL",
      featuredOnly: url.searchParams.get("featuredOnly") || url.searchParams.get("featured") || "ALL",
      page: url.searchParams.get("page") || 1,
      pageSize: url.searchParams.get("pageSize") || 15,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

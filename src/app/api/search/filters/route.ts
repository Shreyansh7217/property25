import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getSearchFilters } from "@/modules/search/filter-resolver";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const purpose = url.searchParams.get("purpose")?.trim() || null;
    const category = url.searchParams.get("category")?.trim().toLowerCase() || null;
    const type = url.searchParams.get("type")?.trim().toLowerCase() || null;

    const schema = await getSearchFilters({
      purposeCode: purpose ? purpose.toUpperCase() : null,
      categorySlug: category,
      propertyTypeSlug: type,
      includeDraftForAdmin: false,
    });

    return NextResponse.json(schema, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

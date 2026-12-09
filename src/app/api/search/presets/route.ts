import { NextResponse } from "next/server";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { getPublicSearchPresets } from "@/modules/search/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const purpose = url.searchParams.get("purpose")?.trim() || null;
    const category = url.searchParams.get("category")?.trim().toLowerCase() || null;

    const result = await getPublicSearchPresets({
      purposeCode: purpose ? purpose.toUpperCase() : null,
      categorySlug: category,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

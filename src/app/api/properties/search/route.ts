import { type NextRequest, NextResponse } from "next/server";
import { searchActiveProperties } from "@/modules/properties/service";
import { parseSearchUrlParams } from "@/validations/search";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawParams: Record<string, string> = {};

  searchParams.forEach((value, key) => {
    rawParams[key] = value;
  });

  const parsed = parseSearchUrlParams(rawParams);

  if (!parsed.isValid && rawParams.minPrice && rawParams.maxPrice) {
    return NextResponse.json(
      {
        error: "INVALID_SEARCH_FILTERS",
        issues: parsed.validationErrors,
      },
      { status: 400 }
    );
  }

  const result = await searchActiveProperties(parsed.filters);

  return NextResponse.json(
    {
      ...result,
      ...(result.dbStatus !== "connected"
        ? { error: "PROPERTY_SEARCH_UNAVAILABLE" }
        : {}),
    },
    {
      status: result.dbStatus === "connected" ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

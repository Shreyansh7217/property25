import { NextResponse } from "next/server";
import { searchPanIndiaCities } from "@/modules/locations/pan-india-queries";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { publicCitySearchQuerySchema } from "@/validations/locations";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = publicCitySearchQuerySchema.parse({
      q: searchParams.get("q") ?? "",
      stateId: searchParams.get("stateId") ?? undefined,
      stateCode: searchParams.get("stateCode") ?? undefined,
      districtId: searchParams.get("districtId") ?? undefined,
      settlementType: searchParams.get("settlementType") ?? undefined,
      popularOnly:
        searchParams.get("popularOnly") === "true" ? true : undefined,
      includeRegions: searchParams.get("includeRegions") !== "false",
      page: searchParams.get("page") ?? 1,
      limit: searchParams.get("limit") ?? 15,
    });

    const result = await searchPanIndiaCities(parsed);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

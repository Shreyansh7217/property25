import { type NextRequest, NextResponse } from "next/server";
import { searchPanIndiaAutocomplete } from "@/modules/locations/pan-india-queries";
import { filterStaticLocationTaxonomy } from "@/modules/locations/service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const city = searchParams.get("city") ?? undefined;
  const stateId = searchParams.get("stateId") ?? undefined;
  const limitRaw = searchParams.get("limit");
  const limit = limitRaw ? Math.min(Math.max(Number(limitRaw) || 8, 1), 16) : 8;

  const result = await searchPanIndiaAutocomplete(query, {
    city,
    stateId,
    limit,
    includeDirectory: searchParams.get("include") === "directory",
  });

  if (result.items.length === 0 && result.dbStatus !== "connected") {
    const fallback = filterStaticLocationTaxonomy(query, city, limit);
    return NextResponse.json(
      {
        items: fallback,
        totalCount: fallback.length,
        dbStatus: result.dbStatus,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  }

  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
    },
  });
}

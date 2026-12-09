import { NextResponse } from "next/server";
import { getDevelopersDirectoryData } from "@/modules/discovery/service";

export const dynamic = "force-dynamic";

/**
 * Public Read-Only Developers Directory JSON API (`GET /api/developers`)
 * Reuses `getDevelopersDirectoryData` returning only verified builder organizations with active portfolios.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim() || undefined;
  const city = url.searchParams.get("city")?.trim() || undefined;
  const reraOnly = url.searchParams.get("rera") === "1" || url.searchParams.get("reraOnly") === "true";

  const data = await getDevelopersDirectoryData({ query, city, reraOnly });

  if (data.dbStatus === "unreachable") {
    return NextResponse.json(
      {
        error: "DEVELOPERS_UNAVAILABLE",
        message: "Verified developer directory is temporarily unavailable.",
        items: [],
        totalCount: 0,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      items: data.developers,
      totalCount: data.totalCount,
      availableCities: data.availableCities,
      dbStatus: data.dbStatus,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
      },
    }
  );
}

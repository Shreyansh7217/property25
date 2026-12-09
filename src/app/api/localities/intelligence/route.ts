import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import {
  getLocalityComparisonPageData,
  getLocalityIntelligenceBySlugs,
} from "@/modules/locality/service";

export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "anon";
  return request.headers.get("x-real-ip")?.trim() || "anon";
}

/**
 * Public Locality Intelligence & Comparison Read API (UI-14 Phase 40)
 * - `GET /api/localities/intelligence?city=bengaluru&locality=whitefield-bengaluru`
 * - `GET /api/localities/intelligence?compareA=bengaluru/whitefield-bengaluru&compareB=bengaluru/indiranagar-bengaluru`
 * Returns strictly measured values, sample counts, source disclosures, and `null` for unavailable metrics.
 */
export async function GET(request: Request) {
  try {
    try {
      await consumeRateLimit(
        "public_locality_intelligence",
        extractClientIp(request),
        120,
        600,
        60
      );
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          { error: "Too many locality intelligence requests. Please retry shortly." },
          { status: 429 }
        );
      }
    }

    const url = new URL(request.url);
    const compareA = url.searchParams.get("compareA");
    const compareB = url.searchParams.get("compareB");

    if (compareA || compareB) {
      const comparison = await getLocalityComparisonPageData(compareA, compareB);
      return NextResponse.json(
        {
          mode: "comparison",
          localityA: comparison.localityA,
          localityB: comparison.localityB,
          duplicateSelection: comparison.duplicateSelection,
          missingRequestedKeys: comparison.missingRequestedKeys,
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const city = url.searchParams.get("city")?.trim() ?? "";
    const locality = url.searchParams.get("locality")?.trim() ?? "";
    if (!city || !locality) {
      return NextResponse.json(
        { error: "Provide both 'city' and 'locality' slug parameters." },
        { status: 400 }
      );
    }

    const detail = await getLocalityIntelligenceBySlugs(city, locality);
    if (!detail) {
      return NextResponse.json(
        { error: "Canonical locality was not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        mode: "locality",
        city: detail.city,
        locality: detail.locality,
        market: detail.market,
        projectsCount: detail.projects.length,
        pois: detail.pois,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load locality intelligence right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

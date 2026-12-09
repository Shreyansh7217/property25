import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";
import { getLocalityMarketTrendSeries } from "@/modules/market-intelligence/snapshot-and-trends-service";
import { localityTrendsQuerySchema } from "@/validations/market-intelligence";

export const dynamic = "force-dynamic";

function extractIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "anon"
  );
}

/**
 * Phase 21 & 37 — Feature-Gated Historical Locality Price Trend Series API.
 * Enforces bounded date windows (<= 60 months) and never interpolates missing periods.
 */
export async function GET(request: Request) {
  try {
    assertMarketIntelligenceModuleEnabled("Locality Historical Price Trends");

    try {
      await consumeRateLimit("market_intel_trends", extractIp(request), 60, 300, 60);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          { error: "RATE_LIMITED", message: "Too many trend requests. Please retry shortly." },
          { status: 429, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const sp = new URL(request.url).searchParams;
    const parsed = localityTrendsQuerySchema.parse({
      citySlug: sp.get("citySlug") ?? "",
      localitySlug: sp.get("localitySlug") ?? "",
      propertyCategory: sp.get("propertyCategory") ?? "RESIDENTIAL",
      listingPurpose: sp.get("listingPurpose") ?? "SALE",
      areaBasis: sp.get("areaBasis") ?? "CARPET",
      dataCategory: sp.get("dataCategory") ?? "LISTING_ASKING_PRICE",
      ...(sp.get("fromMonth") ? { fromMonth: sp.get("fromMonth") } : {}),
      ...(sp.get("toMonth") ? { toMonth: sp.get("toMonth") } : {}),
      ...(sp.get("maxMonths") ? { maxMonths: sp.get("maxMonths") } : {}),
    });

    const trends = await getLocalityMarketTrendSeries(parsed);
    return NextResponse.json(trends, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

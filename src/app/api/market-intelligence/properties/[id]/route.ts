import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";
import { getPublicPropertyPriceInsights } from "@/modules/market-intelligence/snapshot-and-trends-service";

export const dynamic = "force-dynamic";

function extractIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "anon"
  );
}

/**
 * Phase 10 & 37 — Feature-Gated Property Asking-Price Insights & Comparable Summary.
 * Strictly returns ACTIVE published listings only; unpublished/private properties return 404.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertMarketIntelligenceModuleEnabled("Property Price Insights");

    try {
      await consumeRateLimit("market_intel_property", extractIp(request), 60, 300, 60);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          { error: "RATE_LIMITED", message: "Too many insight requests. Please retry shortly." },
          { status: 429, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const { id } = await context.params;
    const insights = await getPublicPropertyPriceInsights(id);
    return NextResponse.json(insights, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

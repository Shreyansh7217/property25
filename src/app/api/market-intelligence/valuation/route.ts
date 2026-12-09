import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";
import { estimatePropertyValueFromDatabase } from "@/modules/market-intelligence/snapshot-and-trends-service";
import { valuationEstimateRequestSchema } from "@/validations/market-intelligence";

export const dynamic = "force-dynamic";

function extractIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "anon"
  );
}

/**
 * Phase 19 — Feature-Gated Explainable Property Valuation API.
 * Strictly returns `INSUFFICIENT_VERIFIED_DATA` when sample policy is unmet; never fabricates values.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertMarketIntelligenceModuleEnabled("Automated Property Valuation");

    try {
      await consumeRateLimit("market_intel_valuation", extractIp(request), 40, 300, 60);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          { error: "RATE_LIMITED", message: "Too many valuation requests. Please retry shortly." },
          { status: 429, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const raw = await readJsonBody(request, 12_000);
    const parsed = valuationEstimateRequestSchema.parse(raw);
    const result = await estimatePropertyValueFromDatabase(parsed);

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

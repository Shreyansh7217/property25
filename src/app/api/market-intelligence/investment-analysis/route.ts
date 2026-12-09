import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { calculateInvestmentCashFlowAnalysis } from "@/modules/market-intelligence/investment-engine";
import { assertMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";
import { investmentAnalysisRequestSchema } from "@/validations/market-intelligence";

export const dynamic = "force-dynamic";

function extractIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "anon"
  );
}

/**
 * Phase 28–31 — Feature-Gated Stateless Rental Yield, Levered Cash Flow &
 * Explicitly Hypothetical Scenario Analysis API.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertMarketIntelligenceModuleEnabled("Investment Cash Flow & Rental Yield Analysis");

    try {
      await consumeRateLimit("market_intel_invest", extractIp(request), 60, 300, 60);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        return NextResponse.json(
          { error: "RATE_LIMITED", message: "Too many calculation requests." },
          { status: 429, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const raw = await readJsonBody(request, 12_000);
    const parsed = investmentAnalysisRequestSchema.parse(raw);
    const result = calculateInvestmentCashFlowAnalysis(parsed);

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

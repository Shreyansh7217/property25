import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceAdminAccess } from "@/modules/market-intelligence/rollout-gate";
import { runAuthorizedMarketDataImport } from "@/modules/market-intelligence/snapshot-and-trends-service";
import { marketDataImportRequestSchema } from "@/validations/market-intelligence";

export const dynamic = "force-dynamic";

/**
 * Phase 41 — Safe Authorized Market Data Import (DRY_RUN default; explicit authorization required for APPLY).
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertMarketIntelligenceAdminAccess(actor, "Authorized Market Data Import");
    const raw = await readJsonBody(request, 250_000);
    const parsed = marketDataImportRequestSchema.parse(raw);
    const result = await runAuthorizedMarketDataImport(parsed, `admin:${actor.userId}`);
    return NextResponse.json(result, {
      status: parsed.mode === "APPLY" ? 201 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

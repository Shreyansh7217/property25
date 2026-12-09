import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceAdminAccess } from "@/modules/market-intelligence/rollout-gate";
import { getSuperAdminBusinessIntelligenceReport } from "@/modules/market-intelligence/snapshot-and-trends-service";

export const dynamic = "force-dynamic";

/**
 * Phase 35 & 40 — Super Admin Business Intelligence & Data Quality Scorecard API.
 * Strictly protected by SUPER_ADMIN RBAC and BE-11 default-deny rollout gate.
 */
export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertMarketIntelligenceAdminAccess(actor, "Super Admin Business Intelligence");
    const report = await getSuperAdminBusinessIntelligenceReport();
    return NextResponse.json(report, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { getCurrentActor } from "@/lib/auth/session";
import { MarketIntelligenceJobRunModel } from "@/models/MarketIntelligence";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceAdminAccess } from "@/modules/market-intelligence/rollout-gate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    assertMarketIntelligenceAdminAccess(actor, "Market Intelligence Job History");
    await connectToMongoDB();

    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? 20) || 20));
    const skip = (page - 1) * limit;

    const [runs, total] = await Promise.all([
      MarketIntelligenceJobRunModel.find({})
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MarketIntelligenceJobRunModel.countDocuments({}),
    ]);

    return NextResponse.json(
      {
        page,
        limit,
        total,
        runs,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

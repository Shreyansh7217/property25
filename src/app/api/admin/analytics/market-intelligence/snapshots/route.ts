import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import { assertMarketIntelligenceAdminAccess } from "@/modules/market-intelligence/rollout-gate";
import {
  runHistoricalBackfillCheck,
  runScheduledMarketSnapshotPipeline,
} from "@/modules/market-intelligence/snapshot-and-trends-service";
import { snapshotTriggerSchema } from "@/validations/market-intelligence";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertMarketIntelligenceAdminAccess(actor, "Market Snapshot Backfill Inspection");
    const backfill = await runHistoricalBackfillCheck({
      dryRun: true,
      triggeredBy: `admin:${actor.userId}`,
    });
    return NextResponse.json(backfill, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertMarketIntelligenceAdminAccess(actor, "Market Snapshot & Aggregation Runner");
    const raw = await readJsonBody(request, 8_000);
    const parsed = snapshotTriggerSchema.parse(raw);
    const result = await runScheduledMarketSnapshotPipeline({
      ...parsed,
      triggeredBy: `admin:${actor.userId}`,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

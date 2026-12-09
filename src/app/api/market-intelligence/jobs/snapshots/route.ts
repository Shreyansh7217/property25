import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/auth/cron";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { marketIntelligenceErrorResponse } from "@/modules/market-intelligence/errors";
import {
  assertMarketIntelligenceAdminAccess,
  assertMarketIntelligenceModuleEnabled,
} from "@/modules/market-intelligence/rollout-gate";
import { runScheduledMarketSnapshotPipeline } from "@/modules/market-intelligence/snapshot-and-trends-service";
import { snapshotTriggerSchema } from "@/validations/market-intelligence";

export const dynamic = "force-dynamic";

/**
 * Phase 23 — Authorized Scheduled Snapshot & Locality Aggregation Job Endpoint.
 * - Protected by `CRON_SECRET` (`isAuthorizedCronRequest`) AND the BE-11 rollout gate.
 * - Intentionally NOT added to `vercel.json` until operational review & feature unlock.
 */
export async function GET(request: Request) {
  try {
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json(
        { error: "UNAUTHENTICATED", message: "Unauthorized scheduled snapshot trigger." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    assertMarketIntelligenceModuleEnabled("Scheduled Market Snapshot Job");

    const result = await runScheduledMarketSnapshotPipeline({
      dryRun: false,
      batchSize: 100,
      runLocalityAggregation: true,
      triggeredBy: "cron:market-snapshots",
    });

    return NextResponse.json(
      { ok: true, result },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    let triggeredBy = "cron:market-snapshots";
    if (!isAuthorizedCronRequest(request)) {
      assertSameOrigin(request);
      const actor = await getCurrentActor();
      assertMarketIntelligenceAdminAccess(actor, "Scheduled Market Snapshot Job");
      triggeredBy = `admin:${actor.userId}`;
    } else {
      assertMarketIntelligenceModuleEnabled("Scheduled Market Snapshot Job");
    }

    const body = await readJsonBody(request, 8_000).catch(() => ({}));
    const parsed = snapshotTriggerSchema.parse(body ?? {});
    const result = await runScheduledMarketSnapshotPipeline({
      ...parsed,
      triggeredBy,
    });

    return NextResponse.json(
      { ok: true, result },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return marketIntelligenceErrorResponse(error);
  }
}

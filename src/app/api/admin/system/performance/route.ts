import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  getSystemPerformanceDashboardData,
  recordTelemetryEvent,
  runSystemHealthDiagnostics,
} from "@/modules/monitoring/service";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await getSystemPerformanceDashboardData(actor);
    return NextResponse.json(
      { data },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to load performance dashboard data." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    await getSystemPerformanceDashboardData(actor);
    const t0 = performance.now();
    const health = await runSystemHealthDiagnostics();
    const durationMs = Number((performance.now() - t0).toFixed(2));

    await recordTelemetryEvent({
      kind: "DB_QUERY",
      routeOrOperation: "admin.system.health_probe",
      method: "POST",
      statusCode: 200,
      durationMs,
      metadata: {
        dbConnected: health.database.connected,
        dbPingMs: health.database.pingMs,
      },
    });

    const updated = await getSystemPerformanceDashboardData(actor);
    return NextResponse.json(
      { data: updated },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Unable to execute diagnostic probe." },
      { status: 500 }
    );
  }
}

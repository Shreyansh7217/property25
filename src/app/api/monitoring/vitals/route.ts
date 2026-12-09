import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { rateLimitRequest } from "@/modules/auth/route-helpers";
import { recordWebVitalMetric } from "@/modules/monitoring/service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await rateLimitRequest(request, "monitoring_vitals", 120, 60).catch((err) => {
      if (err instanceof AuthServiceError && err.statusCode === 429) {
        throw err;
      }
      // Do not fail telemetry if rate-limit store is unavailable
    });
    const body = await request.json();
    const data = await recordWebVitalMetric(body);
    return NextResponse.json(
      { data },
      {
        status: 202,
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode }
      );
    }
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: error.issues[0]?.message ?? "Invalid vital payload." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "TELEMETRY_ERROR", message: "Could not record web vital metric." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import {
  FeatureLockError,
  getFeatureManagementOverview,
  updateFeatureFlagState,
} from "@/modules/features/service";

export const dynamic = "force-dynamic";

function handleFeatureApiError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.statusCode }
    );
  }
  if (error instanceof FeatureLockError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.status }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: error.issues[0]?.message ?? "Invalid feature state payload.",
        issues: error.issues,
      },
      { status: 400 }
    );
  }
  return NextResponse.json(
    {
      error: "INTERNAL_ERROR",
      message:
        error instanceof Error
          ? error.message
          : "Unable to process feature management request.",
    },
    { status: 500 }
  );
}

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const environment = searchParams.get("environment") || undefined;
    const overview = await getFeatureManagementOverview(actor, { environment });
    return NextResponse.json(overview);
  } catch (error) {
    return handleFeatureApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json();
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const userAgent = request.headers.get("user-agent") ?? null;

    const result = await updateFeatureFlagState(actor, body, {
      ipAddress,
      userAgent,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleFeatureApiError(error);
  }
}

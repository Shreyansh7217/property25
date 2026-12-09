import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  getNotificationPlatformSettings,
  updateNotificationPlatformSettings,
} from "@/modules/notifications/admin-service";
import { getNotificationProvidersHealth } from "@/modules/notifications/providers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:access_dashboard");
    const [settings, providersHealth] = await Promise.all([
      getNotificationPlatformSettings(),
      Promise.resolve(getNotificationProvidersHealth()),
    ]);
    return NextResponse.json(
      { data: { settings, providersHealth } },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load notification settings." } },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json();
    const saved = await updateNotificationPlatformSettings(actor, body);
    return NextResponse.json({
      data: {
        settings: saved,
        providersHealth: getNotificationProvidersHealth(),
      },
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: error.issues[0]?.message ?? "Invalid settings payload.",
          },
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to update settings." } },
      { status: 500 }
    );
  }
}

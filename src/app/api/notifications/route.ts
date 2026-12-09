import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  listUserNotifications,
  markAllNotificationsRead,
} from "@/modules/notifications/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const query = Object.fromEntries(searchParams.entries());
    const data = await listUserNotifications(actor, query);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not load notifications." } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const result = await markAllNotificationsRead(actor);
    return NextResponse.json({ data: result });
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
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not update notifications." } },
      { status: 500 }
    );
  }
}

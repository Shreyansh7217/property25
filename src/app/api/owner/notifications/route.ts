import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/modules/notifications/service";
import { ownerNotificationActionSchema } from "@/validations/owner-dashboard";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const result = await listUserNotifications(await getCurrentActor(), {
      filter: url.searchParams.get("filter") ?? "ALL",
      page: url.searchParams.get("page") ?? "1",
      pageSize: url.searchParams.get("pageSize") ?? "25",
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 16_000);
    const parsed = ownerNotificationActionSchema.parse(body);
    const actor = await getCurrentActor();

    if (parsed.action === "MARK_ALL_READ") {
      const result = await markAllNotificationsRead(actor);
      return NextResponse.json(result, { status: 200 });
    }

    const result = await markNotificationRead(actor, parsed.notificationId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

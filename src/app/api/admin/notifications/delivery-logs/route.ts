import { NextResponse } from "next/server";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminDeliveryLogs } from "@/modules/notifications/admin-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const data = await listAdminDeliveryLogs(actor, {
      channel: searchParams.get("channel") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      eventType: searchParams.get("eventType") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      includeDemo: searchParams.get("includeDemo") !== "false",
      page: Number(searchParams.get("page") || 1),
      pageSize: Number(searchParams.get("pageSize") || 25),
    });
    return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not load delivery logs." } },
      { status: 500 }
    );
  }
}

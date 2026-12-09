import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { getBellNotificationsSummary } from "@/modules/notifications/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const { searchParams } = new URL(request.url);
    const since = searchParams.get("since");
    const summary = await getBellNotificationsSummary(actor, since);
    return NextResponse.json(
      { data: summary },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        data: {
          unreadCount: 0,
          latestItems: [],
          serverTimestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  }
}

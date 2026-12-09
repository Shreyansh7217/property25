import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import {
  dispatchDueFollowUpReminders,
  processNotificationOutboxBatch,
} from "@/modules/crm/notifications-outbox";
import { getAdminNotificationsOverview } from "@/modules/notifications/admin-service";
import { evaluateSavedSearchAlerts } from "@/modules/notifications/scheduler";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await getAdminNotificationsOverview(actor);
    return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load notification overview." } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    // Verify admin access via getAdminNotificationsOverview
    await getAdminNotificationsOverview(actor);

    const body = (await request.json().catch(() => ({}))) as {
      job?: "OUTBOX_WORKER" | "DUE_REMINDERS" | "SAVED_SEARCH_DIGEST" | "ALL";
    };
    const job = body.job ?? "ALL";

    const results: Record<string, unknown> = {};
    if (job === "OUTBOX_WORKER" || job === "ALL") {
      results.outbox = await processNotificationOutboxBatch(25);
    }
    if (job === "DUE_REMINDERS" || job === "ALL") {
      results.reminders = await dispatchDueFollowUpReminders(30);
    }
    if (job === "SAVED_SEARCH_DIGEST" || job === "ALL") {
      results.savedSearches = await evaluateSavedSearchAlerts(20);
    }

    return NextResponse.json({ data: results });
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
      { error: { code: "INTERNAL_ERROR", message: "Worker job execution failed." } },
      { status: 500 }
    );
  }
}

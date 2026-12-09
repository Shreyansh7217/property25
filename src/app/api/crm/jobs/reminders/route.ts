import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/auth/cron";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import {
  dispatchDueFollowUpReminders,
  processNotificationOutboxBatch,
} from "@/modules/crm/notifications-outbox";
import { processDueScheduledReminders } from "@/modules/notifications/scheduler";

export const dynamic = "force-dynamic";

async function runReminderJob() {
  const [reminders, scheduledReminders, outbox] = await Promise.all([
    dispatchDueFollowUpReminders(25),
    processDueScheduledReminders(30),
    processNotificationOutboxBatch(25),
  ]);

  return NextResponse.json(
    { ok: true, reminders, scheduledReminders, outbox },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * Vercel Cron handler (`vercel.json` -> `GET /api/crm/jobs/reminders` daily at 04:00 UTC on Hobby).
 * Strictly requires `Authorization: Bearer <CRON_SECRET>` or `x-crm-cron-secret`.
 */
export async function GET(request: Request) {
  try {
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json(
        { error: "Unauthorized reminder trigger." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    return await runReminderJob();
  } catch (error) {
    return domainErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!isAuthorizedCronRequest(request)) {
      assertSameOrigin(request);
      const actor = await getCurrentActor();
      if (
        !actor ||
        !actor.isAuthenticated ||
        (!actor.roles.includes("SUPER_ADMIN") && !actor.roles.includes("ADMIN"))
      ) {
        return NextResponse.json(
          { error: "Unauthorized reminder trigger." },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    return await runReminderJob();
  } catch (error) {
    return domainErrorResponse(error);
  }
}

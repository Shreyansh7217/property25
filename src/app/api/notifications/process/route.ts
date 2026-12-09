import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/auth/cron";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { processNotificationOutboxBatch } from "@/modules/crm/notifications-outbox";
import {
  evaluateSavedSearchAlerts,
  processDueScheduledReminders,
} from "@/modules/notifications/scheduler";

export const dynamic = "force-dynamic";

async function runNotificationProcessingCycle() {
  const [outbox, scheduledReminders, savedSearchAlerts] = await Promise.all([
    processNotificationOutboxBatch(25),
    processDueScheduledReminders(30),
    evaluateSavedSearchAlerts(20),
  ]);

  return NextResponse.json(
    {
      ok: true,
      outbox,
      scheduledReminders,
      savedSearchAlerts,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * Vercel Cron handler (`vercel.json` -> `GET /api/notifications/process` daily at 03:00 UTC on Hobby).
 * Strictly requires `Authorization: Bearer <CRON_SECRET>` (or legacy cron header).
 */
export async function GET(request: Request) {
  try {
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json(
        { error: "Unauthorized notification processor invocation." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    return await runNotificationProcessingCycle();
  } catch (error) {
    return domainErrorResponse(error);
  }
}

/**
 * Manual trigger for authorized Super Admin / Admin or external cron runners.
 */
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
          { error: "Unauthorized notification processor trigger." },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
    }
    return await runNotificationProcessingCycle();
  } catch (error) {
    return domainErrorResponse(error);
  }
}

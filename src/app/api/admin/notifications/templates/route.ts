import { NextResponse } from "next/server";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listAdminNotificationTemplates } from "@/modules/notifications/admin-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    const data = await listAdminNotificationTemplates(actor);
    return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not load notification templates." } },
      { status: 500 }
    );
  }
}

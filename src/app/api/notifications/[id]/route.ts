import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { mutateUserNotificationState } from "@/modules/notifications/service";
import { PropertyNotFoundError } from "@/modules/properties/errors";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const actionSchema = z.object({
  action: z.enum(["READ", "UNREAD", "ARCHIVE", "UNARCHIVE"]).default("READ"),
});

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));
    const { action } = actionSchema.parse(rawBody);

    const updated = await mutateUserNotificationState(actor, id, action);
    return NextResponse.json({ data: updated });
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
    if (error instanceof PropertyNotFoundError) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: error.message } },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not update notification." } },
      { status: 500 }
    );
  }
}

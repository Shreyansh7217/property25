import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { notificationPreferenceSchema } from "@/validations/auth";
import { updateNotificationPreferences } from "@/modules/auth/account-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const input = notificationPreferenceSchema.parse(await readJsonBody(request));
    const preferences = await updateNotificationPreferences(await getCurrentActor(), input);
    return NextResponse.json({ success: true, preferences });
  } catch (error) { return authErrorResponse(error); }
}

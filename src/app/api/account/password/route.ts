import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { changePasswordSchema } from "@/validations/auth";
import { changeAccountPassword } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";
import { clearAuthCookie } from "@/lib/auth/cookie";

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const input = changePasswordSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "password-change", 5, 60 * 60, actor.userId ?? undefined);
    await changeAccountPassword(actor, { currentPassword: input.currentPassword, newPassword: input.newPassword });
    await clearAuthCookie();
    return NextResponse.json({ success: true, signInRequired: true });
  } catch (error) { return authErrorResponse(error); }
}

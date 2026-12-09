import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { emailChangeSchema } from "@/validations/auth";
import { requestEmailChange } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest, requestOrigin } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { email } = emailChangeSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "email-change", 3, 60 * 60, actor.userId ?? undefined);
    const result = await requestEmailChange(actor, email, requestOrigin(request));
    return NextResponse.json({ success: true, deliveryStatus: result.deliveryStatus });
  } catch (error) { return authErrorResponse(error); }
}

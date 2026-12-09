import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { submitBusinessVerification } from "@/modules/auth/account-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";
import { submitBusinessVerificationSchema } from "@/validations/auth";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    submitBusinessVerificationSchema.parse(await readJsonBody(request));
    const actor = await getCurrentActor();
    await rateLimitRequest(request, "business-verification-submit", 3, 24 * 60 * 60, actor.userId ?? undefined);
    const verification = await submitBusinessVerification(actor);
    return NextResponse.json({ success: true, verification });
  } catch (error) { return authErrorResponse(error); }
}

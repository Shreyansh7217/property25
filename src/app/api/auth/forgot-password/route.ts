import { NextResponse } from "next/server";
import { emailRequestSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getEmailConfigurationStatus } from "@/modules/auth/email";
import { requestPasswordReset } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest, requestOrigin } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email } = emailRequestSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "forgot-password", 5, 60 * 60, email);
    await requestPasswordReset(email, requestOrigin(request));
    return NextResponse.json({ success: true, deliveryAvailable: getEmailConfigurationStatus().configured, message: "If an eligible account exists, password reset instructions will be sent." });
  } catch (error) { return authErrorResponse(error); }
}

import { NextResponse } from "next/server";
import { emailRequestSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getEmailConfigurationStatus } from "@/modules/auth/email";
import { resendVerificationEmail } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest, requestOrigin } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email } = emailRequestSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "resend-verification", 5, 60 * 60, email);
    await resendVerificationEmail(email, requestOrigin(request));
    return NextResponse.json({ success: true, deliveryAvailable: getEmailConfigurationStatus().configured, message: "If the account needs verification, a new link will be sent when email delivery is available." });
  } catch (error) { return authErrorResponse(error); }
}

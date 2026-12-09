import { NextResponse } from "next/server";
import { publicListingRegistrationSchema } from "@/validations/auth";
import { readJsonBody, authErrorResponse } from "@/lib/auth/http";
import { registerAccount } from "@/modules/auth/identity-service";
import { getEmailConfigurationStatus } from "@/modules/auth/email";
import { assertSameOrigin, rateLimitRequest, requestOrigin } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = publicListingRegistrationSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "register", 5, 60 * 60, body.email);
    const result = await registerAccount(body, { origin: requestOrigin(request), userAgent: request.headers.get("user-agent") });
    return NextResponse.json({ success: true, accountType: result.accountType, deliveryStatus: result.emailDelivery, deliveryAvailable: getEmailConfigurationStatus().configured }, { status: 201 });
  } catch (error) { return authErrorResponse(error); }
}

import { NextResponse } from "next/server";
import { tokenRequestSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { verifyEmailOrContactToken } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { token } = tokenRequestSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "verify-email", 10, 60 * 60);
    const result = await verifyEmailOrContactToken(token);
    return NextResponse.json({ success: true, ...result });
  } catch (error) { return authErrorResponse(error); }
}

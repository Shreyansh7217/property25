import { NextResponse } from "next/server";
import { resetPasswordSchema } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { resetAccountPassword } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = resetPasswordSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "reset-password", 10, 60 * 60);
    await resetAccountPassword(body.token, body.password);
    return NextResponse.json({ success: true });
  } catch (error) { return authErrorResponse(error); }
}

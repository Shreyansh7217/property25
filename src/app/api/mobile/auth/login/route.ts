import { NextResponse } from "next/server";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { loginSchema } from "@/validations/auth";
import { rateLimitRequest } from "@/modules/auth/route-helpers";
import {
  authenticateMobileClient,
  isValidMobileNativeHeader,
} from "@/modules/mobile/mobile-session-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isValidMobileNativeHeader(request)) {
      return NextResponse.json(
        { error: "INVALID_MOBILE_CLIENT", message: "Valid mobile client header is required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = loginSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "mobile_login", 15, 15 * 60, body.email);

    const result = await authenticateMobileClient({
      email: body.email,
      password: body.password,
      rememberMe: body.rememberMe,
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}

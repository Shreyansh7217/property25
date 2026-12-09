import { getAccountDestination } from "@/modules/auth/destination";
import { NextResponse } from "next/server";
import { loginSchema, safeRedirectPath } from "@/validations/auth";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { readAuthCookie, setAuthCookie } from "@/lib/auth/cookie";
import { authenticateAccount } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = loginSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "login", 20, 15 * 60, body.email);
    const session = await authenticateAccount({ ...body, requiredBroker: safeRedirectPath(body.redirectTo).startsWith("/dashboard/broker"), userAgent: request.headers.get("user-agent"), currentToken: await readAuthCookie() });
    await setAuthCookie(session.token, session.expiresAt, session.persistent);
    const finalRedirect = await getAccountDestination({ userId: session.userId, isAuthenticated: true, roles: session.roles, organizations: [], activeRole: session.activeRole }, body.redirectTo);
    return NextResponse.json({ success: true, redirectTo: finalRedirect, activeRole: session.activeRole });
  } catch (error) { return authErrorResponse(error); }
}

import { capturePotentialLead } from "@/modules/accounts/leads";
import { getAccountDestination } from "@/modules/auth/destination";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { readAuthCookie, setAuthCookie } from "@/lib/auth/cookie";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-verify";
import { authenticateWithFirebaseGoogle } from "@/modules/auth/identity-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";
import { phoneSchema, safeRedirectPath } from "@/validations/auth";

const firebaseGoogleSchema = z.object({
  termsAccepted:z.boolean().optional(),
  phone: phoneSchema.optional(),
  accountType: z.enum(["BUYER", "BROKER", "OWNER"]).optional(),
  accountIntent: z.enum(["VIEWER", "LISTER"]).optional(),
  idToken: z.string().trim().min(20),
  rememberMe: z.boolean().optional().default(true),
  redirectTo: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = firebaseGoogleSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "firebase-google", 25, 15 * 60);

    const verified = await verifyFirebaseIdToken(body.idToken);
    const session = await authenticateWithFirebaseGoogle({
      requiredBroker: safeRedirectPath(body.redirectTo).startsWith("/dashboard/broker"),
      accountType: body.accountType,
      accountIntent: body.accountIntent,
      phone: body.phone,
      termsAccepted:body.termsAccepted,
      email: verified.email,
      fullName: verified.name,
      rememberMe: body.rememberMe,
      userAgent: request.headers.get("user-agent"),
      currentToken: await readAuthCookie(),
    });

    await capturePotentialLead(session.userId, "google", true);
    await setAuthCookie(session.token, session.expiresAt, session.persistent);

    const finalRedirect = await getAccountDestination({ userId: session.userId, isAuthenticated: true, roles: session.roles, organizations: [], activeRole: session.activeRole }, body.redirectTo);
    return NextResponse.json({
      success: true,
      redirectTo: finalRedirect,
      activeRole: session.activeRole,
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}

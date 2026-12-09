import { NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/auth/http";
import { clearAuthCookie, readAuthCookie } from "@/lib/auth/cookie";
import { logoutCurrentSession } from "@/modules/auth/identity-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    try { await logoutCurrentSession(await readAuthCookie()); }
    finally { await clearAuthCookie(); }
    return NextResponse.json({ success: true });
  } catch (error) { return authErrorResponse(error); }
}

import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse } from "@/lib/auth/http";
import { readAuthCookie, clearAuthCookie } from "@/lib/auth/cookie";
import { listOwnSessions, revokeOwnSession } from "@/modules/auth/account-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

export async function DELETE(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { sessionId } = await context.params;
    const sessions = await listOwnSessions(actor, await readAuthCookie());
    const target = sessions.find((session) => session.id === sessionId);
    if (!target) return NextResponse.json({ error: "SESSION_NOT_FOUND", message: "That session is no longer active." }, { status: 404 });
    await revokeOwnSession(actor, sessionId);
    if (target.current) await clearAuthCookie();
    return NextResponse.json({ success: true, currentSessionRevoked: target.current });
  } catch (error) { return authErrorResponse(error); }
}

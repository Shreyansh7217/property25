import { NextResponse } from "next/server";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { resolveMobileActorFromRequest } from "@/modules/mobile/mobile-session-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { actor } = await resolveMobileActorFromRequest(request);
  return NextResponse.json(
    {
      isAuthenticated: actor.isAuthenticated,
      userId: actor.userId,
      activeRole: actor.activeRole,
      roles: actor.roles,
      publicLaunchMode: isPublicLaunchMode(),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

import { NextResponse } from "next/server";
import { isAdminActor, isPublicWaitlistMode } from "@/lib/config/launch-mode";
import type { AuthorizationActor } from "@/lib/auth/session";

export function rejectPublicWrite(actor: AuthorizationActor | null | undefined) {
  if (!isPublicWaitlistMode() || isAdminActor(actor)) return null;

  return NextResponse.json(
    {
      code: "PUBLIC_READ_ONLY",
      message: "This action is locked while the property25 launch is underway.",
    },
    { status: 423, headers: { "Cache-Control": "no-store" } }
  );
}

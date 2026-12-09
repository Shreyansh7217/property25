import { NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor, assertRole } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { AuthorizationError } from "@/lib/auth/session";

export async function GET() {
  try {
    const actor = await getCurrentActor();
    assertRole(actor, ["BUYER", "TENANT", "OWNER", "BROKER", "BUILDER", "ADMIN", "AGENCY_ADMIN", "BUILDER_STAFF", "SUPPORT_STAFF", "MODERATOR", "SUPER_ADMIN"]);
    const account = await getOwnAccount(actor);
    return NextResponse.json({ actor: { userId: actor.userId, roles: actor.roles, activeRole: actor.activeRole }, account });
  } catch (error) {
    if (error instanceof AuthorizationError) return NextResponse.json({ error: error.code, message: error.message }, { status: error.statusCode });
    return authErrorResponse(error);
  }
}

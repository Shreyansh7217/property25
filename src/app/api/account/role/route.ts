import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/lib/auth/session";
import { readAuthCookie } from "@/lib/auth/cookie";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { selectActiveRole } from "@/modules/auth/account-service";
import { assertSameOrigin } from "@/modules/auth/route-helpers";

const roleSchema = z.object({ role: z.enum(["BUYER", "TENANT", "OWNER", "BROKER", "ADMIN", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF", "SUPPORT_STAFF", "MODERATOR", "SUPER_ADMIN"]) }).strict();

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { role } = roleSchema.parse(await readJsonBody(request));
    const actor = await getCurrentActor();
    await selectActiveRole(actor, await readAuthCookie(), role);
    return NextResponse.json({ success: true, role });
  } catch (error) { return authErrorResponse(error); }
}

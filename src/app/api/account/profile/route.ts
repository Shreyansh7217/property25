import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { profileUpdateSchema } from "@/validations/auth";
import { getOwnAccount, updateOwnProfile } from "@/modules/auth/account-service";
import { assertSameOrigin, rateLimitRequest } from "@/modules/auth/route-helpers";

export async function GET() {
  try { return NextResponse.json({ account: await getOwnAccount(await getCurrentActor()) }); }
  catch (error) { return authErrorResponse(error); }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const input = profileUpdateSchema.parse(await readJsonBody(request));
    await rateLimitRequest(request, "profile-update", 20, 60 * 60, actor.userId ?? undefined);
    await updateOwnProfile(actor, input);
    return NextResponse.json({ success: true });
  } catch (error) { return authErrorResponse(error); }
}

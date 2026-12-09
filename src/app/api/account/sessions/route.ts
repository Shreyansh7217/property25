import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { readAuthCookie } from "@/lib/auth/cookie";
import { authErrorResponse } from "@/lib/auth/http";
import { listOwnSessions } from "@/modules/auth/account-service";

export async function GET() {
  try { return NextResponse.json({ sessions: await listOwnSessions(await getCurrentActor(), await readAuthCookie()) }); }
  catch (error) { return authErrorResponse(error); }
}

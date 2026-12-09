import { NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { listBusinessVerifications } from "@/modules/admin/users-service";

export async function GET() {
  try { return NextResponse.json({ verifications: await listBusinessVerifications(await getCurrentActor()) }); }
  catch (error) { return authErrorResponse(error); }
}

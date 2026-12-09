import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse } from "@/lib/auth/http";
import { getAccountPrivacySummary } from "@/modules/auth/account-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const summary = await getAccountPrivacySummary(await getCurrentActor());
    return NextResponse.json(
      { privacy: summary },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse } from "@/lib/auth/http";
import { adminProspects } from "@/modules/accounts/leads";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    return NextResponse.json(
      await adminProspects(
        await getCurrentActor(),
        new URL(request.url).searchParams,
      ),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}

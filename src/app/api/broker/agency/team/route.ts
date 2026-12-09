import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { listAgencyTeamAndInvitations } from "@/modules/agency/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const team = await listAgencyTeamAndInvitations(
      await getCurrentActor(),
      url.searchParams.get("agencyId") ?? undefined
    );
    return NextResponse.json(team, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return domainErrorResponse(error);
  }
}

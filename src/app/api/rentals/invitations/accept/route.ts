import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import { acceptTenantOnboardingInvitation } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 8_000);
    const result = await acceptTenantOnboardingInvitation(
      await getCurrentActor(),
      body
    );
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

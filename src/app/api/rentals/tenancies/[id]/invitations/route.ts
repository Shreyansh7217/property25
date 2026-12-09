import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import { createTenantOnboardingInvitation } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 12_000);
    const invitation = await createTenantOnboardingInvitation(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(invitation, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import { updateMaintenanceTicket } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  try {
    assertSameOrigin(request);
    const { ticketId } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const ticket = await updateMaintenanceTicket(
      await getCurrentActor(),
      ticketId,
      body
    );
    return NextResponse.json(
      { ticket },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

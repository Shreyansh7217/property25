import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse, RentalValidationError } from "@/modules/rentals/errors";
import { createAuthorizedRentPaymentIntent } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = (await readJsonBody(request, 8_000)) as { scheduleItemId?: string };
    if (!body?.scheduleItemId || typeof body.scheduleItemId !== "string") {
      throw new RentalValidationError("scheduleItemId is required.");
    }
    const intent = await createAuthorizedRentPaymentIntent(
      await getCurrentActor(),
      id,
      body.scheduleItemId
    );
    return NextResponse.json(intent, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

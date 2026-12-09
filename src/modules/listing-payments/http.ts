import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { getCurrentActor, type AuthorizationActor } from "@/lib/auth/session";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { ListingPaymentError } from "./rules";
import { requireListingCustomer } from "./service";
export async function listingRoute(
  request: Request,
  mutation: boolean,
  work: (actor: AuthorizationActor, body: unknown) => Promise<unknown>,
) {
  try {
    if (mutation) assertSameOrigin(request);
    const actor = await getCurrentActor();
    const id = await requireListingCustomer(actor);
    await consumeRateLimit(
      mutation ? "listing-payment-write" : "listing-payment-read",
      id,
      mutation ? 30 : 120,
      60,
    );
    return NextResponse.json(
      await work(actor, mutation ? await readJsonBody(request) : null),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof ListingPaymentError)
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.statusCode },
      );
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    )
      return NextResponse.json(
        {
          error: "ORDER_CONFLICT",
          message:
            "A payment order already exists for these properties. Continue from payment history.",
        },
        { status: 409 },
      );
    return authErrorResponse(error);
  }
}

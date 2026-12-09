import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody, authErrorResponse } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { recoverListingGatewayOrder } from "@/modules/listing-payments/admin";
import { ListingPaymentError } from "@/modules/listing-payments/rules";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    return NextResponse.json(
      await recoverListingGatewayOrder(
        await getCurrentActor(),
        await readJsonBody(request),
      ),
    );
  } catch (error) {
    if (error instanceof ListingPaymentError)
      return NextResponse.json(
        { message: error.message, error: error.code },
        { status: error.statusCode },
      );
    return authErrorResponse(error);
  }
}

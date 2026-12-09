import { NextResponse } from "next/server";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import { processVerifiedRentPaymentWebhook } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature");
    const result = await processVerifiedRentPaymentWebhook({
      rawBody,
      signatureHeader,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

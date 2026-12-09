import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { authErrorResponse } from "@/lib/auth/http";
import { getListingPayment } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const order = await getListingPayment(await getCurrentActor(), id);
    if (order.status !== "CAPTURED")
      return NextResponse.json(
        {
          error: "PAYMENT_NOT_CAPTURED",
          message:
            "An acknowledgement is available after capture is confirmed.",
        },
        { status: 409 },
      );
    const text = [
      "property25 — Payment acknowledgement",
      `Reference: ${order._id}`,
      `Razorpay order: ${order.razorpayOrderId}`,
      `Razorpay payment: ${order.paymentId}`,
      `Amount paid: INR ${(order.totalPaise / 100).toFixed(2)}`,
      `Properties: ${order.propertyIds.length}`,
      `Captured at: ${order.capturedAt?.toISOString()}`,
      "",
      "This acknowledges the confirmed payment. It is not a tax invoice.",
      "Property publication remains subject to admin approval.",
    ].join("\n");
    return new Response(text, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="property25-payment-${order._id}.txt"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return authErrorResponse(error);
  }
}

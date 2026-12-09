import { NextResponse } from "next/server";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import { getSuperAdminRentalOperationsOverview } from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getSuperAdminRentalOperationsOverview(
      await getCurrentActor()
    );
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

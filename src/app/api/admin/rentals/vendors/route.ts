import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import {
  createApprovedMaintenanceVendor,
  listMaintenanceVendors,
} from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const vendors = await listMaintenanceVendors(await getCurrentActor());
    return NextResponse.json(
      { vendors },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 12_000);
    const vendor = await createApprovedMaintenanceVendor(
      await getCurrentActor(),
      body
    );
    return NextResponse.json(
      { vendor },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

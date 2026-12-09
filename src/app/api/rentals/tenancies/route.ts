import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import {
  createRentalTenancyDraft,
  listAuthorizedTenancies,
} from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const tenancies = await listAuthorizedTenancies(await getCurrentActor());
    return NextResponse.json(
      { tenancies },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await readJsonBody(request, 24_000);
    const tenancy = await createRentalTenancyDraft(await getCurrentActor(), body);
    return NextResponse.json(
      { tenancy },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

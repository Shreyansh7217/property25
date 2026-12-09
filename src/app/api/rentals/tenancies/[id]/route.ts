import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import {
  getAuthorizedTenancyDetail,
  updateAuthorizedTenancy,
} from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getAuthorizedTenancyDetail(await getCurrentActor(), id);
    return NextResponse.json(detail, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const tenancy = await updateAuthorizedTenancy(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(
      { tenancy },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

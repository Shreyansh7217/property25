import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { updateLendingPartner } from "@/modules/home-loans/catalog-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 16_000);
    const partner = await updateLendingPartner(await getCurrentActor(), id, body);
    return NextResponse.json(
      { partner },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { referApplicationToAuthorizedPartner } from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 12_000);
    const result = await referApplicationToAuthorizedPartner(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(result, {
      status: result.reusedIdempotent ? 200 : 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

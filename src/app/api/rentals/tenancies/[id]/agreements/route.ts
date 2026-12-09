import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { rentalErrorResponse } from "@/modules/rentals/errors";
import {
  createOrGetAgreementDraft,
  getAuthorizedTenancyDetail,
  updateAgreementVersionOrWorkflow,
} from "@/modules/rentals/rental-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getAuthorizedTenancyDetail(await getCurrentActor(), id);
    return NextResponse.json(
      {
        agreement: detail.agreement,
        jurisdictionGuidance: detail.jurisdictionGuidance,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const { id } = await context.params;
    const body = await readJsonBody(request, 32_000);
    const agreement = await createOrGetAgreementDraft(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(
      { agreement },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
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
    const body = await readJsonBody(request, 48_000);
    const agreement = await updateAgreementVersionOrWorkflow(
      await getCurrentActor(),
      id,
      body
    );
    return NextResponse.json(
      { agreement },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return rentalErrorResponse(error);
  }
}

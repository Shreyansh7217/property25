import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import {
  listApplicantLoanApplications,
  submitLoanApplication,
} from "@/modules/home-loans/application-service";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const applications = await listApplicantLoanApplications(
      await getCurrentActor()
    );
    return NextResponse.json(
      { applications },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const readOnlyResponse = rejectPublicWrite(actor);
    if (readOnlyResponse) return readOnlyResponse;
    const body = await readJsonBody(request, 24_000);
    const result = await submitLoanApplication(actor, body);
    return NextResponse.json(result, {
      status: result.reusedIdempotent ? 200 : 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

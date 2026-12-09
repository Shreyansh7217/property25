import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { estimatePreliminaryLoanEligibility } from "@/modules/home-loans/eligibility-and-comparison";
import { homeLoanErrorResponse } from "@/modules/home-loans/errors";
import { assertHomeLoansModuleEnabled } from "@/modules/home-loans/rollout-gate";

export const dynamic = "force-dynamic";

/**
 * Stateless preliminary loan eligibility estimation (Phase 09 & 10).
 * Strictly does NOT persist personal financial inputs to MongoDB.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertHomeLoansModuleEnabled("Home Loan Eligibility Estimator");
    const body = await readJsonBody(request, 12_000);
    const estimate = estimatePreliminaryLoanEligibility(body);
    return NextResponse.json(estimate, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return homeLoanErrorResponse(error);
  }
}

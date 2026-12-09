import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import {
  REGULATORY_REVIEW_STATUSES,
  type RegulatoryReviewStatus,
} from "@/models/StampDutyRule";
import { stampDutyErrorResponse } from "@/lib/calculators/stamp-duty-rollout-gate";
import { compareStaticVsVersionedRuleEngine } from "@/lib/calculators/stamp-duty-static-migration";
import {
  createAdminDraftStampDutyRule,
  listAdminStampDutyRules,
} from "@/modules/calculators/stamp-duty-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    const url = new URL(request.url);
    const stateCode = url.searchParams.get("stateCode")?.trim() || undefined;
    const rawReview = url.searchParams.get("reviewStatus")?.trim().toUpperCase();
    const reviewStatus =
      rawReview &&
      (REGULATORY_REVIEW_STATUSES as readonly string[]).includes(rawReview)
        ? (rawReview as RegulatoryReviewStatus)
        : undefined;

    const data = await listAdminStampDutyRules(actor, { stateCode, reviewStatus });
    const parity = compareStaticVsVersionedRuleEngine();

    return NextResponse.json(
      {
        ...data,
        paritySummary: {
          totalCases: parity.totalCases,
          passedCases: parity.passedCases,
          disagreementCount: parity.disagreements.length,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return stampDutyErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const body = await request.json();
    const rule = await createAdminDraftStampDutyRule(actor, body);
    return NextResponse.json(
      { rule },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return stampDutyErrorResponse(error);
  }
}

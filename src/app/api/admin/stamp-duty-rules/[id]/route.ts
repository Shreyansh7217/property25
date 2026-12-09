import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import {
  REGULATORY_REVIEW_STATUSES,
  RULE_PUBLICATION_STATUSES,
} from "@/models/StampDutyRule";
import { stampDutyErrorResponse } from "@/lib/calculators/stamp-duty-rollout-gate";
import {
  getAdminStampDutyRuleWithHistory,
  transitionAdminStampDutyRuleStatus,
} from "@/modules/calculators/stamp-duty-service";

export const dynamic = "force-dynamic";

const transitionSchema = z
  .object({
    expectedVersion: z.number().int().positive(),
    reviewStatus: z.enum(REGULATORY_REVIEW_STATUSES),
    publicationStatus: z.enum(RULE_PUBLICATION_STATUSES),
    sourceVerificationDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    changeReason: z.string().trim().min(5).max(400),
  })
  .strict();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const data = await getAdminStampDutyRuleWithHistory(actor, id);
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return stampDutyErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const { id } = await context.params;
    const body = transitionSchema.parse(await request.json());
    const updated = await transitionAdminStampDutyRuleStatus(actor, id, body);
    return NextResponse.json(
      { rule: updated },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return stampDutyErrorResponse(error);
  }
}

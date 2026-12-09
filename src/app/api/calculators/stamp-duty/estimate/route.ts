import { NextResponse } from "next/server";
import { z } from "zod";
import { executeControlledStampDutyEstimate } from "@/modules/calculators/stamp-duty-service";
import type { VersionedCalculationFailureCode } from "@/lib/calculators/stamp-duty-rule-engine";

export const dynamic = "force-dynamic";

const estimateInputSchema = z.object({
  stateCode: z.string().trim().min(1).max(8),
  subJurisdictionCode: z.string().trim().max(64).optional(),
  transactionType: z.enum(["SALE", "CONVEYANCE", "GIFT", "LEASE"]).optional(),
  propertyCategory: z.enum(["RESIDENTIAL", "COMMERCIAL", "PLOT_LAND"]).optional(),
  buyerCategory: z.enum(["MALE", "FEMALE_SOLE", "JOINT_MALE_FEMALE"]).optional(),
  transactionValueInr: z.coerce.number(),
  guidelineValueInr: z.coerce.number().nullable().optional(),
  asOfDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

function statusForFailureCode(code: VersionedCalculationFailureCode): number {
  switch (code) {
    case "MISSING_JURISDICTION":
    case "INVALID_TRANSACTION_VALUE":
      return 400;
    case "CONFLICTING_ACTIVE_RULES":
      return 409;
    case "UNSUPPORTED_JURISDICTION":
    case "UNVERIFIED_RULE_ONLY":
    case "EXPIRED_RULE":
    case "MISSING_GUIDELINE_VALUE":
      return 422;
  }
}

async function handleEstimate(raw: unknown) {
  const parsed = estimateInputSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        errorCode: "INVALID_REQUEST",
        message:
          parsed.error.issues[0]?.message ??
          "Invalid stamp duty calculation parameters.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { ruleSourceMode, result } = await executeControlledStampDutyEstimate({
    stateCode: parsed.data.stateCode,
    subJurisdictionCode: parsed.data.subJurisdictionCode || undefined,
    transactionType: parsed.data.transactionType,
    propertyCategory: parsed.data.propertyCategory,
    buyerCategory: parsed.data.buyerCategory,
    transactionValueInr: parsed.data.transactionValueInr,
    guidelineValueInr: parsed.data.guidelineValueInr ?? null,
    asOfDate: parsed.data.asOfDate,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        ruleSourceMode,
        errorCode: result.errorCode,
        message: result.message,
        ...(result.conflictingRuleIds
          ? { conflictingRuleIds: result.conflictingRuleIds }
          : {}),
      },
      {
        status: statusForFailureCode(result.errorCode),
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      ruleSourceMode,
      estimate: result,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const sp = url.searchParams;
  const rawGuideline = sp.get("guidelineValueInr");
  return handleEstimate({
    stateCode: sp.get("stateCode") ?? "",
    subJurisdictionCode: sp.get("subJurisdictionCode") ?? undefined,
    transactionType: sp.get("transactionType") ?? undefined,
    propertyCategory: sp.get("propertyCategory") ?? undefined,
    buyerCategory: sp.get("buyerCategory") ?? undefined,
    transactionValueInr: sp.get("transactionValueInr") ?? "",
    guidelineValueInr:
      rawGuideline !== null && rawGuideline.trim() !== ""
        ? rawGuideline
        : undefined,
    asOfDate: sp.get("asOfDate") ?? undefined,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return handleEstimate(body);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        errorCode: "INVALID_JSON",
        message: "Request body must be valid JSON.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
}

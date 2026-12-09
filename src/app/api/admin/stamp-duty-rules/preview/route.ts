import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentActor } from "@/lib/auth/session";
import {
  assertAdminStampDutyRuleAccess,
  stampDutyErrorResponse,
} from "@/lib/calculators/stamp-duty-rollout-gate";
import {
  evaluateSingleRuleFormula,
  restrictedRuleFormulaSchema,
  type VersionedStampDutyRule,
} from "@/lib/calculators/stamp-duty-rule-engine";
import { compareStaticVsVersionedRuleEngine } from "@/lib/calculators/stamp-duty-static-migration";

export const dynamic = "force-dynamic";

const previewRequestSchema = z
  .object({
    mode: z.enum(["SINGLE_FORMULA", "STATIC_PARITY_REPORT"]).default("SINGLE_FORMULA"),
    chargeType: z
      .enum(["STAMP_DUTY", "REGISTRATION_FEE", "STATUTORY_SURCHARGE"])
      .default("STAMP_DUTY"),
    roundingMode: z
      .enum(["NEAREST_RUPEE", "CEIL_RUPEE", "CEIL_100"])
      .default("NEAREST_RUPEE"),
    formula: restrictedRuleFormulaSchema.optional(),
    chargeableValueInr: z.number().positive().max(100_000_000_000).optional(),
    buyerCategory: z
      .enum(["MALE", "FEMALE_SOLE", "JOINT_MALE_FEMALE"])
      .default("MALE"),
    propertyCategory: z
      .enum(["RESIDENTIAL", "COMMERCIAL", "PLOT_LAND"])
      .default("RESIDENTIAL"),
  })
  .strict();

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertAdminStampDutyRuleAccess(actor);

    const parsed = previewRequestSchema.parse(await request.json());

    if (parsed.mode === "STATIC_PARITY_REPORT") {
      const parity = compareStaticVsVersionedRuleEngine();
      return NextResponse.json(
        { ok: true, mode: "STATIC_PARITY_REPORT", parity },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!parsed.formula || !parsed.chargeableValueInr) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message:
            "Both formula and a positive chargeableValueInr are required for SINGLE_FORMULA preview.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const syntheticRule: VersionedStampDutyRule = {
      id: "preview_sandbox",
      ruleCode: "PREVIEW_SANDBOX",
      stateCode: "XX",
      stateName: "Sandbox Preview",
      subJurisdictionCode: "PREVIEW",
      subJurisdictionLabel: "Formula Sandbox Preview",
      chargeType: parsed.chargeType,
      transactionType: "SALE",
      propertyCategory: "ANY",
      buyerCategory: "ANY",
      valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
      valuationTermLabel: "Guideline Value",
      formula: parsed.formula,
      roundingMode: parsed.roundingMode,
      effectiveFrom: "2026-01-01",
      effectiveTo: null,
      officialDepartmentName: "Sandbox Preview",
      officialSourceUrl: "https://landspacefinder.in",
      officialReferenceCitation: "Preview Only — Not Persisted",
      sourceVerificationDate: null,
      exclusions: [],
      legalNotes: "",
      reviewStatus: "DRAFT",
      publicationStatus: "DRAFT",
      version: 1,
    };

    const evaluation = evaluateSingleRuleFormula(
      syntheticRule,
      parsed.chargeableValueInr,
      {
        buyerCategory: parsed.buyerCategory,
        propertyCategory: parsed.propertyCategory,
      }
    );

    return NextResponse.json(
      { ok: true, mode: "SINGLE_FORMULA", evaluation },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return stampDutyErrorResponse(error);
  }
}

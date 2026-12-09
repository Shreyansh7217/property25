import { z } from "zod";
import {
  REGULATORY_REVIEW_STATUSES,
  RULE_PUBLICATION_STATUSES,
  STATUTORY_CHARGE_TYPES,
  type RegulatoryReviewStatus,
  type RestrictedRuleFormula,
  type RulePublicationStatus,
  type StatutoryChargeType,
} from "@/models/StampDutyRule";

/**
 * property25 — Safe, Non-Executable Statutory Rule Calculation & Selection Engine
 * (BE-06 Phases 28, 29, 33–37, 41, 44, 45).
 *
 * SECURITY & PRECISION GUARANTEES:
 * - ZERO `eval`, ZERO `new Function`, ZERO arbitrary JavaScript formula strings.
 * - Strict declarative Zod schemas for PERCENTAGE, FIXED_FEE, PERCENTAGE_PLUS_FIXED, and TIERED_SLABS.
 * - Controlled integer basis-point arithmetic (`ratePercent * 100` integer bp) to eliminate
 *   floating-point drift in statutory calculations.
 * - Deterministic effective-date resolution, explicit conflict rejection, and honest unavailable states
 *   (NEVER returns ₹0 when a jurisdiction/rule is missing, expired, unverified, or conflicting!).
 */

export const additionalComponentSchema = z
  .object({
    label: z.string().trim().min(2).max(120),
    ratePercent: z.number().min(0).max(25),
    appliesTo: z.enum(["CHARGEABLE_VALUE", "BASE_DUTY"]),
  })
  .strict();

export const tierSlabSchema = z
  .object({
    maxInclusiveInr: z.number().positive().nullable(),
    ratePercent: z.number().min(0).max(25),
    label: z.string().trim().max(120).optional(),
  })
  .strict();

export const concessionSchema = z
  .object({
    code: z.string().trim().min(2).max(64),
    label: z.string().trim().min(2).max(160),
    buyerCategory: z.enum(["MALE", "FEMALE_SOLE", "JOINT_MALE_FEMALE"]).optional(),
    propertyCategory: z.enum(["RESIDENTIAL", "COMMERCIAL", "PLOT_LAND"]).optional(),
    deltaPercent: z.number().min(-15).max(15).optional(),
    overrideRatePercent: z.number().min(0).max(25).optional(),
  })
  .strict()
  .refine(
    (c) => c.deltaPercent !== undefined || c.overrideRatePercent !== undefined,
    "Concession must define either deltaPercent or overrideRatePercent."
  );

export const restrictedRuleFormulaSchema: z.ZodType<RestrictedRuleFormula> =
  z.discriminatedUnion("kind", [
    z
      .object({
        kind: z.literal("PERCENTAGE"),
        ratePercent: z.number().min(0).max(25),
        minFeeInr: z.number().nonnegative().nullable().optional(),
        maxFeeInr: z.number().positive().nullable().optional(),
        additionalComponents: z.array(additionalComponentSchema).max(6).optional(),
        concessions: z.array(concessionSchema).max(8).optional(),
      })
      .strict(),
    z
      .object({
        kind: z.literal("FIXED_FEE"),
        fixedFeeInr: z.number().nonnegative().max(10_000_000),
      })
      .strict(),
    z
      .object({
        kind: z.literal("PERCENTAGE_PLUS_FIXED"),
        ratePercent: z.number().min(0).max(25),
        fixedFeeInr: z.number().nonnegative().max(10_000_000),
        fixedFeeLabel: z.string().trim().max(120).optional(),
        minFeeInr: z.number().nonnegative().nullable().optional(),
        maxFeeInr: z.number().positive().nullable().optional(),
        concessions: z.array(concessionSchema).max(8).optional(),
      })
      .strict(),
    z
      .object({
        kind: z.literal("TIERED_SLABS"),
        slabs: z.array(tierSlabSchema).min(1).max(10),
        minFeeInr: z.number().nonnegative().nullable().optional(),
        maxFeeInr: z.number().positive().nullable().optional(),
        additionalComponents: z.array(additionalComponentSchema).max(6).optional(),
        concessions: z.array(concessionSchema).max(8).optional(),
      })
      .strict(),
  ]);

export const stampDutyRuleRecordSchema = z
  .object({
    ruleCode: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[A-Z0-9_-]+$/, "Rule code must be uppercase alphanumeric with _ or -."),
    stateCode: z
      .string()
      .trim()
      .length(2)
      .regex(/^[A-Z]{2}$/),
    stateName: z.string().trim().min(2).max(80),
    subJurisdictionCode: z.string().trim().min(2).max(64).regex(/^[A-Z0-9_]+$/),
    subJurisdictionLabel: z.string().trim().min(3).max(140),
    chargeType: z.enum(STATUTORY_CHARGE_TYPES),
    transactionType: z.enum(["SALE", "CONVEYANCE", "GIFT", "LEASE"]).default("SALE"),
    propertyCategory: z
      .enum(["RESIDENTIAL", "COMMERCIAL", "PLOT_LAND", "ANY"])
      .default("ANY"),
    buyerCategory: z
      .enum(["MALE", "FEMALE_SOLE", "JOINT_MALE_FEMALE", "ANY"])
      .default("ANY"),
    valuationBasis: z
      .enum([
        "HIGHER_OF_DEED_OR_GUIDELINE",
        "DECLARED_VALUE",
        "GUIDELINE_VALUE_REQUIRED",
      ])
      .default("HIGHER_OF_DEED_OR_GUIDELINE"),
    valuationTermLabel: z.string().trim().min(3).max(100),
    formula: restrictedRuleFormulaSchema,
    roundingMode: z
      .enum(["NEAREST_RUPEE", "CEIL_RUPEE", "CEIL_100"])
      .default("NEAREST_RUPEE"),
    effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "effectiveFrom must use YYYY-MM-DD."),
    effectiveTo: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    officialDepartmentName: z.string().trim().min(4).max(180),
    officialSourceUrl: z
      .string()
      .trim()
      .url()
      .refine(
        (u) => u.startsWith("https://"),
        "Official source URL must use HTTPS."
      ),
    officialReferenceCitation: z.string().trim().min(5).max(320),
    sourceVerificationDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    exclusions: z.array(z.string().trim().min(3).max(220)).max(12).default([]),
    legalNotes: z.string().trim().max(2000).default(""),
    reviewStatus: z.enum(REGULATORY_REVIEW_STATUSES).default("DRAFT"),
    publicationStatus: z.enum(RULE_PUBLICATION_STATUSES).default("DRAFT"),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.effectiveTo && data.effectiveTo < data.effectiveFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["effectiveTo"],
        message: "effectiveTo cannot precede effectiveFrom.",
      });
    }
    if (data.reviewStatus === "VERIFIED" && !data.sourceVerificationDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceVerificationDate"],
        message: "VERIFIED regulatory rules must specify sourceVerificationDate.",
      });
    }
    if (data.publicationStatus === "APPROVED_FOR_PUBLIC" && data.reviewStatus !== "VERIFIED") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["publicationStatus"],
        message: "Only VERIFIED rules can be marked APPROVED_FOR_PUBLIC.",
      });
    }
    if (data.formula.kind === "TIERED_SLABS") {
      let prevMax = 0;
      for (let i = 0; i < data.formula.slabs.length; i++) {
        const slab = data.formula.slabs[i]!;
        if (slab.maxInclusiveInr === null) {
          if (i !== data.formula.slabs.length - 1) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["formula", "slabs"],
              message: "Unbounded slab (maxInclusiveInr: null) must be the final slab.",
            });
          }
        } else {
          if (slab.maxInclusiveInr <= prevMax) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["formula", "slabs"],
              message: "Tiered slabs must be strictly ascending in maxInclusiveInr.",
            });
          }
          prevMax = slab.maxInclusiveInr;
        }
      }
    }
  });

export interface VersionedStampDutyRule {
  id: string;
  ruleCode: string;
  stateCode: string;
  stateName: string;
  subJurisdictionCode: string;
  subJurisdictionLabel: string;
  chargeType: StatutoryChargeType;
  transactionType: "SALE" | "CONVEYANCE" | "GIFT" | "LEASE";
  propertyCategory: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND" | "ANY";
  buyerCategory: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE" | "ANY";
  valuationBasis:
    | "HIGHER_OF_DEED_OR_GUIDELINE"
    | "DECLARED_VALUE"
    | "GUIDELINE_VALUE_REQUIRED";
  valuationTermLabel: string;
  formula: RestrictedRuleFormula;
  roundingMode: "NEAREST_RUPEE" | "CEIL_RUPEE" | "CEIL_100";
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo: string | null;
  supersededByRuleId?: string | null;
  officialDepartmentName: string;
  officialSourceUrl: string;
  officialReferenceCitation: string;
  sourceVerificationDate: string | null;
  exclusions: string[];
  legalNotes: string;
  reviewStatus: RegulatoryReviewStatus;
  publicationStatus: RulePublicationStatus;
  version: number;
}

export interface RuleEngineCalculationInput {
  stateCode: string;
  subJurisdictionCode?: string;
  transactionType?: "SALE" | "CONVEYANCE" | "GIFT" | "LEASE";
  propertyCategory?: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND";
  buyerCategory?: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE";
  transactionValueInr: number;
  guidelineValueInr?: number | null;
  asOfDate?: string; // YYYY-MM-DD (defaults to today)
}

export interface RuleEvaluationLine {
  label: string;
  rateDescription: string;
  amountInr: number;
}

export interface SingleRuleEvalResult {
  ruleId: string;
  ruleCode: string;
  version: number;
  chargeType: StatutoryChargeType;
  totalInr: number;
  effectivePct: number;
  capApplied: boolean;
  minApplied: boolean;
  appliedConcessionLabel: string | null;
  breakdown: RuleEvaluationLine[];
}

export type VersionedCalculationFailureCode =
  | "INVALID_TRANSACTION_VALUE"
  | "MISSING_JURISDICTION"
  | "UNSUPPORTED_JURISDICTION"
  | "UNVERIFIED_RULE_ONLY"
  | "EXPIRED_RULE"
  | "CONFLICTING_ACTIVE_RULES"
  | "MISSING_GUIDELINE_VALUE";

export type VersionedRuleEngineResult =
  | {
      ok: true;
      stateCode: string;
      stateName: string;
      subJurisdictionCode: string;
      subJurisdictionLabel: string;
      asOfDate: string;
      transactionValueInr: number;
      guidelineValueInr: number | null;
      chargeableValueInr: number;
      valuationBasisLabel: string;
      stampDuty: SingleRuleEvalResult;
      registrationFee: SingleRuleEvalResult;
      totalStatutoryEstimateInr: number;
      officialDepartmentName: string;
      officialSourceUrl: string;
      officialReferenceCitation: string;
      effectiveFrom: string;
      sourceVerificationDate: string | null;
      exclusions: string[];
      disclaimer: string;
    }
  | {
      ok: false;
      errorCode: VersionedCalculationFailureCode;
      message: string;
      conflictingRuleIds?: string[];
    };

function applyRounding(
  exactValue: number,
  mode: "NEAREST_RUPEE" | "CEIL_RUPEE" | "CEIL_100"
): number {
  if (mode === "CEIL_RUPEE") return Math.ceil(exactValue);
  if (mode === "CEIL_100") return Math.ceil(exactValue / 100) * 100;
  return Math.round(exactValue);
}

/**
 * Controlled integer basis-point multiplication (1% = 100 bp, 0.01% = 1 bp)
 * avoids IEEE-754 floating-point rounding drift.
 */
export function multiplyByPercentExact(amountInr: number, ratePercent: number): number {
  const scaledBp = Math.round(ratePercent * 10_000); // 100.0000% = 1_000_000
  return (amountInr * scaledBp) / 1_000_000;
}

/**
 * Evaluates a single validated declarative formula safely (ZERO eval).
 */
export function evaluateSingleRuleFormula(
  rule: VersionedStampDutyRule,
  chargeableValueInr: number,
  context: {
    buyerCategory: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE";
    propertyCategory: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND";
  }
): SingleRuleEvalResult {
  const formula = restrictedRuleFormulaSchema.parse(rule.formula);
  const breakdown: RuleEvaluationLine[] = [];
  let appliedConcessionLabel: string | null = null;
  let capApplied = false;
  let minApplied = false;

  const findConcession = (
    concessions?: Array<{
      code: string;
      label: string;
      buyerCategory?: "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE";
      propertyCategory?: "RESIDENTIAL" | "COMMERCIAL" | "PLOT_LAND";
      deltaPercent?: number;
      overrideRatePercent?: number;
    }>
  ) => {
    if (!concessions) return null;
    return (
      concessions.find(
        (c) =>
          (!c.buyerCategory || c.buyerCategory === context.buyerCategory) &&
          (!c.propertyCategory || c.propertyCategory === context.propertyCategory)
      ) ?? null
    );
  };

  let totalInr = 0;

  if (formula.kind === "FIXED_FEE") {
    totalInr = applyRounding(formula.fixedFeeInr, rule.roundingMode);
    breakdown.push({
      label:
        rule.chargeType === "REGISTRATION_FEE"
          ? "Fixed Statutory Registration Fee"
          : "Fixed Statutory Duty",
      rateDescription: "Flat statutory fee",
      amountInr: totalInr,
    });
  } else if (formula.kind === "PERCENTAGE") {
    const conc = findConcession(formula.concessions);
    let effectiveBasePct = formula.ratePercent;
    if (conc) {
      appliedConcessionLabel = conc.label;
      effectiveBasePct =
        conc.overrideRatePercent !== undefined
          ? conc.overrideRatePercent
          : Math.max(0, formula.ratePercent + (conc.deltaPercent ?? 0));
    }

    const baseExact = multiplyByPercentExact(chargeableValueInr, effectiveBasePct);
    const baseRounded = applyRounding(baseExact, rule.roundingMode);
    breakdown.push({
      label: appliedConcessionLabel
        ? `Base ${rule.chargeType === "REGISTRATION_FEE" ? "Registration Fee" : "Stamp Duty"} (${appliedConcessionLabel})`
        : rule.chargeType === "REGISTRATION_FEE"
          ? "Base Registration Fee"
          : "Base Stamp Duty",
      rateDescription: `${effectiveBasePct}% of chargeable value`,
      amountInr: baseRounded,
    });

    totalInr = baseRounded;

    for (const comp of formula.additionalComponents ?? []) {
      const targetBase =
        comp.appliesTo === "BASE_DUTY" ? baseExact : chargeableValueInr;
      const compAmt = applyRounding(
        multiplyByPercentExact(targetBase, comp.ratePercent),
        rule.roundingMode
      );
      breakdown.push({
        label: comp.label,
        rateDescription:
          comp.appliesTo === "BASE_DUTY"
            ? `${comp.ratePercent}% of Base Duty`
            : `${comp.ratePercent}% of chargeable value`,
        amountInr: compAmt,
      });
      totalInr += compAmt;
    }

    if (formula.minFeeInr != null && totalInr < formula.minFeeInr) {
      totalInr = applyRounding(formula.minFeeInr, rule.roundingMode);
      minApplied = true;
    }
    if (formula.maxFeeInr != null && totalInr > formula.maxFeeInr) {
      totalInr = applyRounding(formula.maxFeeInr, rule.roundingMode);
      capApplied = true;
    }
  } else if (formula.kind === "PERCENTAGE_PLUS_FIXED") {
    const conc = findConcession(formula.concessions);
    let pct = formula.ratePercent;
    if (conc) {
      appliedConcessionLabel = conc.label;
      pct =
        conc.overrideRatePercent !== undefined
          ? conc.overrideRatePercent
          : Math.max(0, formula.ratePercent + (conc.deltaPercent ?? 0));
    }

    let pctAmt = applyRounding(
      multiplyByPercentExact(chargeableValueInr, pct),
      rule.roundingMode
    );
    if (formula.minFeeInr != null && pctAmt < formula.minFeeInr) {
      pctAmt = applyRounding(formula.minFeeInr, rule.roundingMode);
      minApplied = true;
    }
    if (formula.maxFeeInr != null && pctAmt > formula.maxFeeInr) {
      pctAmt = applyRounding(formula.maxFeeInr, rule.roundingMode);
      capApplied = true;
    }

    const fixedAmt = applyRounding(formula.fixedFeeInr, rule.roundingMode);
    breakdown.push({
      label:
        rule.chargeType === "REGISTRATION_FEE"
          ? "Percentage Registration Fee"
          : "Base Stamp Duty",
      rateDescription: `${pct}% of chargeable value`,
      amountInr: pctAmt,
    });
    if (fixedAmt > 0) {
      breakdown.push({
        label: formula.fixedFeeLabel || "Statutory Pasting / Fixed Charge",
        rateDescription: "Fixed statutory charge",
        amountInr: fixedAmt,
      });
    }
    totalInr = pctAmt + fixedAmt;
  } else {
    // TIERED_SLABS (e.g., Karnataka value-band stamp duty)
    const matchedSlab =
      formula.slabs.find(
        (s) => s.maxInclusiveInr === null || chargeableValueInr <= s.maxInclusiveInr
      ) ?? formula.slabs[formula.slabs.length - 1]!;

    const conc = findConcession(formula.concessions);
    let slabPct = matchedSlab.ratePercent;
    if (conc) {
      appliedConcessionLabel = conc.label;
      slabPct =
        conc.overrideRatePercent !== undefined
          ? conc.overrideRatePercent
          : Math.max(0, matchedSlab.ratePercent + (conc.deltaPercent ?? 0));
    }

    const baseExact = multiplyByPercentExact(chargeableValueInr, slabPct);
    const baseRounded = applyRounding(baseExact, rule.roundingMode);
    breakdown.push({
      label: matchedSlab.label || `Base Stamp Duty (${slabPct}% Value Slab)`,
      rateDescription: `${slabPct}% of chargeable value`,
      amountInr: baseRounded,
    });
    totalInr = baseRounded;

    for (const comp of formula.additionalComponents ?? []) {
      const targetBase =
        comp.appliesTo === "BASE_DUTY" ? baseExact : chargeableValueInr;
      const compAmt = applyRounding(
        multiplyByPercentExact(targetBase, comp.ratePercent),
        rule.roundingMode
      );
      breakdown.push({
        label: comp.label,
        rateDescription:
          comp.appliesTo === "BASE_DUTY"
            ? `${comp.ratePercent}% of Base Duty`
            : `${comp.ratePercent}% of chargeable value`,
        amountInr: compAmt,
      });
      totalInr += compAmt;
    }

    if (formula.minFeeInr != null && totalInr < formula.minFeeInr) {
      totalInr = applyRounding(formula.minFeeInr, rule.roundingMode);
      minApplied = true;
    }
    if (formula.maxFeeInr != null && totalInr > formula.maxFeeInr) {
      totalInr = applyRounding(formula.maxFeeInr, rule.roundingMode);
      capApplied = true;
    }
  }

  const effectivePct =
    chargeableValueInr > 0
      ? Math.round((totalInr / chargeableValueInr) * 10_000) / 100
      : 0;

  return {
    ruleId: rule.id,
    ruleCode: rule.ruleCode,
    version: rule.version,
    chargeType: rule.chargeType,
    totalInr,
    effectivePct,
    capApplied,
    minApplied,
    appliedConcessionLabel,
    breakdown,
  };
}

function ruleSpecificityScore(rule: VersionedStampDutyRule): number {
  let score = 0;
  if (rule.subJurisdictionCode !== "ALL") score += 4;
  if (rule.propertyCategory !== "ANY") score += 2;
  if (rule.buyerCategory !== "ANY") score += 1;
  return score;
}

/**
 * Checks whether two effective-date windows overlap for the same rule scope.
 */
export function doDateRangesOverlap(
  aFrom: string,
  aTo: string | null,
  bFrom: string,
  bTo: string | null
): boolean {
  const aEnd = aTo ?? "9999-12-31";
  const bEnd = bTo ?? "9999-12-31";
  return aFrom <= bEnd && bFrom <= aEnd;
}

/**
 * Deterministic rule selection & statutory calculation across a set of versioned rules.
 * - Strictly separates STAMP_DUTY and REGISTRATION_FEE rule lookup.
 * - Enforces effective dates (`effectiveFrom <= asOfDate <= effectiveTo`).
 * - Rejects conflicting active rules at equal specificity (never guesses!).
 * - Never defaults missing/expired/unverified jurisdictions to ₹0.
 */
export function evaluateVersionedStampDutyRules(
  rules: readonly VersionedStampDutyRule[],
  input: RuleEngineCalculationInput
): VersionedRuleEngineResult {
  const stateCode = (input.stateCode ?? "").trim().toUpperCase();
  if (!stateCode || stateCode.length !== 2) {
    return {
      ok: false,
      errorCode: "MISSING_JURISDICTION",
      message: "A valid 2-letter Indian State/UT jurisdiction code is required.",
    };
  }

  const txVal = Number(input.transactionValueInr);
  if (!Number.isFinite(txVal) || txVal <= 0) {
    return {
      ok: false,
      errorCode: "INVALID_TRANSACTION_VALUE",
      message: "Transaction value must be strictly greater than zero.",
    };
  }

  const asOfDate =
    input.asOfDate && /^\d{4}-\d{2}-\d{2}$/.test(input.asOfDate)
      ? input.asOfDate
      : new Date().toISOString().slice(0, 10);

  const txType = input.transactionType ?? "SALE";
  const propCat = input.propertyCategory ?? "RESIDENTIAL";
  const buyerCat = input.buyerCategory ?? "MALE";

  const stateRules = rules.filter((r) => r.stateCode.toUpperCase() === stateCode);
  if (stateRules.length === 0) {
    return {
      ok: false,
      errorCode: "UNSUPPORTED_JURISDICTION",
      message: `No verified official stamp duty or registration rules are available for jurisdiction "${stateCode}". Never assume ₹0 statutory charges.`,
    };
  }

  const selectForChargeType = (
    chargeType: "STAMP_DUTY" | "REGISTRATION_FEE"
  ):
    | { ok: true; rule: VersionedStampDutyRule }
    | { ok: false; errorCode: VersionedCalculationFailureCode; message: string; conflictingRuleIds?: string[] } => {
    const chargeRules = stateRules.filter(
      (r) =>
        r.chargeType === chargeType &&
        r.transactionType === txType &&
        (r.propertyCategory === "ANY" || r.propertyCategory === propCat) &&
        (r.buyerCategory === "ANY" || r.buyerCategory === buyerCat) &&
        (!input.subJurisdictionCode ||
          r.subJurisdictionCode === input.subJurisdictionCode ||
          r.subJurisdictionCode === "ALL")
    );

    if (chargeRules.length === 0) {
      return {
        ok: false,
        errorCode: "UNSUPPORTED_JURISDICTION",
        message: `No ${chargeType.replaceAll("_", " ").toLowerCase()} rule matched ${stateCode} (${input.subJurisdictionCode ?? "default"}).`,
      };
    }

    const approvedVerified = chargeRules.filter(
      (r) =>
        r.reviewStatus === "VERIFIED" &&
        r.publicationStatus === "APPROVED_FOR_PUBLIC"
    );

    if (approvedVerified.length === 0) {
      return {
        ok: false,
        errorCode: "UNVERIFIED_RULE_ONLY",
        message: `Official ${chargeType.replaceAll("_", " ").toLowerCase()} rules for ${stateCode} are still under verification and not approved for live estimates.`,
      };
    }

    const effective = approvedVerified.filter(
      (r) =>
        r.effectiveFrom <= asOfDate &&
        (!r.effectiveTo || r.effectiveTo >= asOfDate)
    );

    if (effective.length === 0) {
      return {
        ok: false,
        errorCode: "EXPIRED_RULE",
        message: `No active ${chargeType.replaceAll("_", " ").toLowerCase()} rule is effective for ${stateCode} on ${asOfDate} (existing rules are expired or future-dated).`,
      };
    }

    // Pick highest specificity; reject ambiguous ties (conflicting rules)
    const maxScore = Math.max(...effective.map(ruleSpecificityScore));
    const topCandidates = effective.filter(
      (r) => ruleSpecificityScore(r) === maxScore
    );

    if (topCandidates.length > 1) {
      return {
        ok: false,
        errorCode: "CONFLICTING_ACTIVE_RULES",
        message: `Conflicting active ${chargeType.replaceAll("_", " ").toLowerCase()} rules detected for ${stateCode} on ${asOfDate}. Calculation halted until resolved.`,
        conflictingRuleIds: topCandidates.map((r) => r.id),
      };
    }

    return { ok: true, rule: topCandidates[0]! };
  };

  const stampPick = selectForChargeType("STAMP_DUTY");
  if (!stampPick.ok) return stampPick;

  const regPick = selectForChargeType("REGISTRATION_FEE");
  if (!regPick.ok) return regPick;

  const guideVal =
    input.guidelineValueInr !== null &&
    input.guidelineValueInr !== undefined &&
    Number.isFinite(Number(input.guidelineValueInr)) &&
    Number(input.guidelineValueInr) > 0
      ? Number(input.guidelineValueInr)
      : null;

  if (
    (stampPick.rule.valuationBasis === "GUIDELINE_VALUE_REQUIRED" ||
      regPick.rule.valuationBasis === "GUIDELINE_VALUE_REQUIRED") &&
    guideVal === null
  ) {
    return {
      ok: false,
      errorCode: "MISSING_GUIDELINE_VALUE",
      message: `${stampPick.rule.valuationTermLabel} is legally required to calculate statutory charges for ${stampPick.rule.stateName}.`,
    };
  }

  const chargeableValueInr =
    stampPick.rule.valuationBasis === "DECLARED_VALUE"
      ? Math.round(txVal)
      : Math.round(guideVal !== null ? Math.max(txVal, guideVal) : txVal);

  const stampDuty = evaluateSingleRuleFormula(stampPick.rule, chargeableValueInr, {
    buyerCategory: buyerCat,
    propertyCategory: propCat,
  });
  const registrationFee = evaluateSingleRuleFormula(regPick.rule, chargeableValueInr, {
    buyerCategory: buyerCat,
    propertyCategory: propCat,
  });

  return {
    ok: true,
    stateCode: stampPick.rule.stateCode,
    stateName: stampPick.rule.stateName,
    subJurisdictionCode: stampPick.rule.subJurisdictionCode,
    subJurisdictionLabel: stampPick.rule.subJurisdictionLabel,
    asOfDate,
    transactionValueInr: Math.round(txVal),
    guidelineValueInr: guideVal ? Math.round(guideVal) : null,
    chargeableValueInr,
    valuationBasisLabel:
      guideVal !== null
        ? `Higher of Transaction Value and ${stampPick.rule.valuationTermLabel}`
        : `Declared Transaction Value (${stampPick.rule.valuationTermLabel} not provided)`,
    stampDuty,
    registrationFee,
    totalStatutoryEstimateInr: stampDuty.totalInr + registrationFee.totalInr,
    officialDepartmentName: stampPick.rule.officialDepartmentName,
    officialSourceUrl: stampPick.rule.officialSourceUrl,
    officialReferenceCitation: stampPick.rule.officialReferenceCitation,
    effectiveFrom: stampPick.rule.effectiveFrom,
    sourceVerificationDate: stampPick.rule.sourceVerificationDate,
    exclusions: stampPick.rule.exclusions,
    disclaimer:
      "Educational estimate based on verified official rules. Confirm final stamp duty and registration fees with the Sub-Registrar on the date of deed execution.",
  };
}

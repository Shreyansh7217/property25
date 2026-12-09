import { describe, expect, it } from "vitest";
import {
  doDateRangesOverlap,
  evaluateSingleRuleFormula,
  evaluateVersionedStampDutyRules,
  multiplyByPercentExact,
  restrictedRuleFormulaSchema,
  stampDutyRuleRecordSchema,
  type VersionedStampDutyRule,
} from "@/lib/calculators/stamp-duty-rule-engine";
import {
  VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
  compareStaticVsVersionedRuleEngine,
} from "@/lib/calculators/stamp-duty-static-migration";

function makeRule(overrides: Partial<VersionedStampDutyRule>): VersionedStampDutyRule {
  return {
    id: "rule_test_1",
    ruleCode: "TEST_RULE_1",
    stateCode: "TS",
    stateName: "Test State",
    subJurisdictionCode: "ALL",
    subJurisdictionLabel: "Statewide",
    chargeType: "STAMP_DUTY",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Guideline Value",
    formula: { kind: "PERCENTAGE", ratePercent: 5 },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2024-01-01",
    effectiveTo: null,
    officialDepartmentName: "Test Registration Department",
    officialSourceUrl: "https://example.gov.in",
    officialReferenceCitation: "Test Gazette 2024",
    sourceVerificationDate: "2026-11-25",
    exclusions: [],
    legalNotes: "",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
    ...overrides,
  };
}

describe("BE-06 Phase 47 — Versioned Indian Stamp Duty & Registration Rule Engine", () => {
  it("1. evaluates PERCENTAGE formula accurately", () => {
    const out = evaluateSingleRuleFormula(
      makeRule({ formula: { kind: "PERCENTAGE", ratePercent: 5.5 } }),
      10_000_000,
      { buyerCategory: "MALE", propertyCategory: "RESIDENTIAL" }
    );
    expect(out.totalInr).toBe(550_000);
    expect(out.effectivePct).toBe(5.5);
  });

  it("2. evaluates FIXED_FEE formula accurately", () => {
    const out = evaluateSingleRuleFormula(
      makeRule({
        chargeType: "REGISTRATION_FEE",
        formula: { kind: "FIXED_FEE", fixedFeeInr: 15_000 },
      }),
      7_500_000,
      { buyerCategory: "MALE", propertyCategory: "RESIDENTIAL" }
    );
    expect(out.totalInr).toBe(15_000);
  });

  it("3. evaluates PERCENTAGE_PLUS_FIXED formula accurately (Delhi 1% + ₹100)", () => {
    const out = evaluateSingleRuleFormula(
      makeRule({
        chargeType: "REGISTRATION_FEE",
        formula: {
          kind: "PERCENTAGE_PLUS_FIXED",
          ratePercent: 1,
          fixedFeeInr: 100,
          fixedFeeLabel: "Statutory Pasting Fee",
        },
      }),
      5_000_000,
      { buyerCategory: "MALE", propertyCategory: "RESIDENTIAL" }
    );
    expect(out.totalInr).toBe(50_100);
    expect(out.breakdown).toHaveLength(2);
  });

  it("4. evaluates TIERED_SLABS across low, mid, and upper Karnataka value bands", () => {
    const kaUrban = VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES.find(
      (r) => r.ruleCode === "KA_URBAN_STAMP_SLABS"
    )!;
    const low = evaluateSingleRuleFormula(kaUrban, 1_800_000, {
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
    });
    const mid = evaluateSingleRuleFormula(kaUrban, 3_500_000, {
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
    });
    const high = evaluateSingleRuleFormula(kaUrban, 10_000_000, {
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
    });
    expect(low.totalInr).toBe(40_320); // 2% + 12% of base duty
    expect(mid.totalInr).toBe(117_600); // 3% (105,000) + 12% (12,600)
    expect(high.totalInr).toBe(560_000); // 5% (500,000) + 12% (60,000)
  });

  it("5. applies minFeeInr floor when computed duty is below minimum", () => {
    const out = evaluateSingleRuleFormula(
      makeRule({
        formula: { kind: "PERCENTAGE", ratePercent: 1, minFeeInr: 5_000 },
      }),
      200_000,
      { buyerCategory: "MALE", propertyCategory: "RESIDENTIAL" }
    );
    expect(out.totalInr).toBe(5_000);
    expect(out.minApplied).toBe(true);
  });

  it("6. applies maxFeeInr cap (Maharashtra ₹30,000 registration cap)", () => {
    const mhReg = VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES.find(
      (r) => r.ruleCode === "MH_REGISTRATION_FEE_CAP_30K"
    )!;
    const out = evaluateSingleRuleFormula(mhReg, 10_000_000, {
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
    });
    expect(out.totalInr).toBe(30_000);
    expect(out.capApplied).toBe(true);
  });

  it("7. applies matching concession (Maharashtra Sole Female Residential 1% rebate)", () => {
    const res = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "MH",
        subJurisdictionCode: "MUMBAI_MCGM",
        transactionValueInr: 10_000_000,
        buyerCategory: "FEMALE_SOLE",
        propertyCategory: "RESIDENTIAL",
        asOfDate: "2026-11-26",
      }
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.stampDuty.totalInr).toBe(500_000);
      expect(res.stampDuty.appliedConcessionLabel).toContain("Women Residential");
      expect(res.registrationFee.totalInr).toBe(30_000);
      expect(res.totalStatutoryEstimateInr).toBe(530_000);
    }
  });

  it("8. does NOT apply residential women rebate to Commercial property in Maharashtra", () => {
    const res = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "MH",
        subJurisdictionCode: "PUNE_THANE_NAGPUR_CORP",
        transactionValueInr: 2_000_000,
        buyerCategory: "FEMALE_SOLE",
        propertyCategory: "COMMERCIAL",
        asOfDate: "2026-11-26",
      }
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.stampDuty.totalInr).toBe(140_000); // full 7%
      expect(res.stampDuty.appliedConcessionLabel).toBeNull();
      expect(res.registrationFee.totalInr).toBe(20_000); // 1% uncapped
    }
  });

  it("9. applies overrideRatePercent concessions in Delhi (Female 4%, Joint 5%)", () => {
    const female = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "DL",
        subJurisdictionCode: "GNCTD_STANDARD",
        transactionValueInr: 10_000_000,
        buyerCategory: "FEMALE_SOLE",
        propertyCategory: "RESIDENTIAL",
        asOfDate: "2026-11-26",
      }
    );
    expect(female.ok && female.stampDuty.totalInr).toBe(400_000);

    const joint = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "DL",
        subJurisdictionCode: "GNCTD_STANDARD",
        transactionValueInr: 10_000_000,
        buyerCategory: "JOINT_MALE_FEMALE",
        propertyCategory: "RESIDENTIAL",
        asOfDate: "2026-11-26",
      }
    );
    expect(joint.ok && joint.stampDuty.totalInr).toBe(500_000);
  });

  it("10. selects exact effective-date rule version (Karnataka 1% on 2025-08-30 vs 2% on 2025-08-31)", () => {
    const pre = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "KA",
        subJurisdictionCode: "URBAN_CORPORATION",
        transactionValueInr: 10_000_000,
        asOfDate: "2025-08-30",
      }
    );
    const post = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "KA",
        subJurisdictionCode: "URBAN_CORPORATION",
        transactionValueInr: 10_000_000,
        asOfDate: "2025-08-31",
      }
    );
    expect(pre.ok).toBe(true);
    expect(post.ok).toBe(true);
    if (pre.ok && post.ok) {
      expect(pre.registrationFee.ruleCode).toBe("KA_REGISTRATION_FEE_1PCT_PRE_2025");
      expect(pre.registrationFee.totalInr).toBe(100_000);
      expect(post.registrationFee.ruleCode).toBe("KA_REGISTRATION_FEE_2PCT_2025");
      expect(post.registrationFee.totalInr).toBe(200_000);
    }
  });

  it("11. returns EXPIRED_RULE when no rule is effective on asOfDate (never ₹0)", () => {
    const res = evaluateVersionedStampDutyRules(
      [
        makeRule({ effectiveFrom: "2020-01-01", effectiveTo: "2023-12-31" }),
        makeRule({
          id: "reg_1",
          ruleCode: "TEST_REG",
          chargeType: "REGISTRATION_FEE",
          effectiveFrom: "2020-01-01",
          effectiveTo: "2023-12-31",
        }),
      ],
      {
        stateCode: "TS",
        transactionValueInr: 5_000_000,
        asOfDate: "2026-11-26",
      }
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errorCode).toBe("EXPIRED_RULE");
  });

  it("12. returns UNVERIFIED_RULE_ONLY when only DRAFT/unapproved rules exist", () => {
    const res = evaluateVersionedStampDutyRules(
      [
        makeRule({ reviewStatus: "DRAFT", publicationStatus: "DRAFT" }),
        makeRule({
          id: "reg_draft",
          ruleCode: "TEST_REG_DRAFT",
          chargeType: "REGISTRATION_FEE",
          reviewStatus: "DRAFT",
          publicationStatus: "DRAFT",
        }),
      ],
      {
        stateCode: "TS",
        transactionValueInr: 5_000_000,
        asOfDate: "2026-11-26",
      }
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errorCode).toBe("UNVERIFIED_RULE_ONLY");
  });

  it("13. rejects missing or malformed stateCode with MISSING_JURISDICTION", () => {
    const res = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      { stateCode: "", transactionValueInr: 5_000_000 }
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errorCode).toBe("MISSING_JURISDICTION");
  });

  it("14. returns UNSUPPORTED_JURISDICTION for unverified Indian States (HR, UP) — never ₹0", () => {
    for (const code of ["HR", "UP", "TN", "GJ"]) {
      const res = evaluateVersionedStampDutyRules(
        VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
        { stateCode: code, transactionValueInr: 10_000_000, asOfDate: "2026-11-26" }
      );
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errorCode).toBe("UNSUPPORTED_JURISDICTION");
    }
  });

  it("15. rejects conflicting active rules at equal specificity with CONFLICTING_ACTIVE_RULES", () => {
    const res = evaluateVersionedStampDutyRules(
      [
        makeRule({ id: "conflict_a", ruleCode: "TS_STAMP_A" }),
        makeRule({ id: "conflict_b", ruleCode: "TS_STAMP_B" }),
        makeRule({
          id: "ts_reg",
          ruleCode: "TS_REG",
          chargeType: "REGISTRATION_FEE",
        }),
      ],
      { stateCode: "TS", transactionValueInr: 5_000_000, asOfDate: "2026-11-26" }
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe("CONFLICTING_ACTIVE_RULES");
      expect(res.conflictingRuleIds).toEqual(["conflict_a", "conflict_b"]);
    }
  });

  it("16. rejects zero or negative transaction values with INVALID_TRANSACTION_VALUE", () => {
    for (const val of [0, -500_000, Number.NaN]) {
      const res = evaluateVersionedStampDutyRules(
        VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
        { stateCode: "KA", transactionValueInr: val }
      );
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.errorCode).toBe("INVALID_TRANSACTION_VALUE");
    }
  });

  it("17. requires guideline value when valuationBasis is GUIDELINE_VALUE_REQUIRED", () => {
    const rules = [
      makeRule({ valuationBasis: "GUIDELINE_VALUE_REQUIRED" }),
      makeRule({
        id: "reg_g",
        ruleCode: "TS_REG_G",
        chargeType: "REGISTRATION_FEE",
        valuationBasis: "GUIDELINE_VALUE_REQUIRED",
      }),
    ];
    const missing = evaluateVersionedStampDutyRules(rules, {
      stateCode: "TS",
      transactionValueInr: 5_000_000,
      asOfDate: "2026-11-26",
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errorCode).toBe("MISSING_GUIDELINE_VALUE");
  });

  it("18. charges on higher of deed value vs guideline/circle rate value", () => {
    const res = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: "DL",
        subJurisdictionCode: "GNCTD_STANDARD",
        transactionValueInr: 8_000_000,
        guidelineValueInr: 10_000_000,
        buyerCategory: "FEMALE_SOLE",
        asOfDate: "2026-11-26",
      }
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.chargeableValueInr).toBe(10_000_000);
      expect(res.stampDuty.totalInr).toBe(400_000);
      expect(res.registrationFee.totalInr).toBe(100_100);
    }
  });

  it("19. enforces strict governance validation on stampDutyRuleRecordSchema", () => {
    const base = {
      ruleCode: "TN_TEST_STAMP_2026",
      stateCode: "TN",
      stateName: "Tamil Nadu",
      subJurisdictionCode: "ALL",
      subJurisdictionLabel: "Statewide",
      chargeType: "STAMP_DUTY",
      valuationTermLabel: "Guideline Value",
      formula: { kind: "PERCENTAGE", ratePercent: 7 },
      effectiveFrom: "2026-01-01",
      officialDepartmentName: "TN Registration Dept",
      officialSourceUrl: "https://tnreginet.gov.in",
      officialReferenceCitation: "TN Stamp Act Schedule I",
    };

    // VERIFIED without sourceVerificationDate -> rejected
    expect(() =>
      stampDutyRuleRecordSchema.parse({
        ...base,
        reviewStatus: "VERIFIED",
        sourceVerificationDate: null,
      })
    ).toThrow(/sourceVerificationDate/i);

    // APPROVED_FOR_PUBLIC while DRAFT -> rejected
    expect(() =>
      stampDutyRuleRecordSchema.parse({
        ...base,
        reviewStatus: "DRAFT",
        publicationStatus: "APPROVED_FOR_PUBLIC",
      })
    ).toThrow(/Only VERIFIED rules/i);

    // effectiveTo < effectiveFrom -> rejected
    expect(() =>
      stampDutyRuleRecordSchema.parse({
        ...base,
        effectiveFrom: "2026-06-01",
        effectiveTo: "2026-01-01",
      })
    ).toThrow(/cannot precede/i);

    // Non-HTTPS source URL -> rejected
    expect(() =>
      stampDutyRuleRecordSchema.parse({
        ...base,
        officialSourceUrl: "http://insecure.gov.in",
      })
    ).toThrow(/HTTPS/i);
  });

  it("20. strictly rejects non-declarative / arbitrary executable formula payloads", () => {
    expect(() =>
      restrictedRuleFormulaSchema.parse({
        kind: "EVAL_JS",
        expression: "process.exit(1)",
      })
    ).toThrow();

    expect(() =>
      restrictedRuleFormulaSchema.parse({
        kind: "PERCENTAGE",
        ratePercent: 5,
        customEval: "() => 0",
      })
    ).toThrow();
  });

  it("21. preserves basis-point arithmetic precision and detects date range overlaps accurately", () => {
    expect(multiplyByPercentExact(10_000_000, 5.6)).toBe(560_000);
    expect(multiplyByPercentExact(3_333_300, 1.15)).toBeCloseTo(38_332.95, 6);
    expect(doDateRangesOverlap("2015-04-01", "2025-08-30", "2025-08-31", null)).toBe(
      false
    );
    expect(doDateRangesOverlap("2015-04-01", "2025-08-31", "2025-08-31", null)).toBe(
      true
    );
  });

  it("22. achieves 8/8 exact parity between static calculator and declarative versioned rule engine", () => {
    const report = compareStaticVsVersionedRuleEngine();
    expect(report.totalCases).toBe(8);
    expect(report.passedCases).toBe(8);
    expect(report.disagreements).toEqual([]);
  });
});

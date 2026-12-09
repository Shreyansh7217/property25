import mongoose from "mongoose";
import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import {
  StampDutyRuleModel,
  StampDutyRuleRevisionModel,
} from "@/models/StampDutyRule";
import {
  evaluateVersionedStampDutyRules,
} from "@/lib/calculators/stamp-duty-rule-engine";
import {
  VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
  compareStaticVsVersionedRuleEngine,
} from "@/lib/calculators/stamp-duty-static-migration";

/**
 * Land Space Finder — Read-Only Dry-Run Stamp Duty & Registration Rule Equivalence Audit
 * (BE-06 Phases 32, 43).
 *
 * ZERO database writes — verifies:
 * 1. Exact parity across all independently derived statutory test cases (MH, KA, DL).
 * 2. Effective-date historical accuracy (Karnataka 1% pre-2025-08-31 vs 2% post-2025-08-31).
 * 3. Honest unavailable errors for unverified jurisdictions (e.g., HR, UP — NEVER ₹0).
 * 4. MongoDB collection counts (confirming no unauthorized production writes).
 */
async function main() {
  const parity = compareStaticVsVersionedRuleEngine();

  const kaHistorical = evaluateVersionedStampDutyRules(
    VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
    {
      stateCode: "KA",
      subJurisdictionCode: "URBAN_CORPORATION",
      transactionValueInr: 10_000_000,
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2025-08-30",
    }
  );

  const kaCurrent = evaluateVersionedStampDutyRules(
    VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
    {
      stateCode: "KA",
      subJurisdictionCode: "URBAN_CORPORATION",
      transactionValueInr: 10_000_000,
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2025-08-31",
    }
  );

  const unsupportedHaryana = evaluateVersionedStampDutyRules(
    VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
    {
      stateCode: "HR",
      transactionValueInr: 10_000_000,
      asOfDate: "2026-11-26",
    }
  );

  let mongoCounts: { rules: number; revisions: number } | null = null;
  if (isMongoConfigured()) {
    await connectToMongoDB();
    const [rules, revisions] = await Promise.all([
      StampDutyRuleModel.countDocuments({}),
      StampDutyRuleRevisionModel.countDocuments({}),
    ]);
    mongoCounts = { rules, revisions };
    await mongoose.disconnect();
  }

  const report = {
    mode: "DRY_RUN_READ_ONLY",
    verifiedVersionedBaselineRules: VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES.length,
    parity: {
      totalCases: parity.totalCases,
      passedCases: parity.passedCases,
      disagreements: parity.disagreements,
    },
    effectiveDateChecks: {
      kaPreAug31_2025_regFeeInr: kaHistorical.ok
        ? kaHistorical.registrationFee.totalInr
        : null,
      kaPostAug31_2025_regFeeInr: kaCurrent.ok
        ? kaCurrent.registrationFee.totalInr
        : null,
      expectedPreAug31: 100_000,
      expectedPostAug31: 200_000,
    },
    unsupportedStateGuard: {
      stateCode: "HR",
      ok: unsupportedHaryana.ok,
      errorCode: unsupportedHaryana.ok ? null : unsupportedHaryana.errorCode,
    },
    mongoCollectionCounts: mongoCounts,
  };

  console.log(JSON.stringify(report, null, 2));

  if (
    parity.disagreements.length > 0 ||
    !kaHistorical.ok ||
    kaHistorical.registrationFee.totalInr !== 100_000 ||
    !kaCurrent.ok ||
    kaCurrent.registrationFee.totalInr !== 200_000 ||
    unsupportedHaryana.ok ||
    unsupportedHaryana.errorCode !== "UNSUPPORTED_JURISDICTION"
  ) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

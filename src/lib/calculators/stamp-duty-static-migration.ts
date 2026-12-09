import {
  calculateStampDutyAndRegistration,
  type BuyerOwnershipCategory,
  type StampDutyPropertyCategory,
} from "@/lib/calculators/stamp-duty-rules";
import {
  evaluateVersionedStampDutyRules,
  type VersionedStampDutyRule,
} from "@/lib/calculators/stamp-duty-rule-engine";

/**
 * property25 — Static-to-MongoDB Regulatory Rule Equivalence Blueprint &
 * Independently Verified Statutory Test Case Registry (BE-06 Phases 31, 32, 43).
 *
 * CRITICAL SAFETY RULES:
 * - Strictly covers ONLY the 3 jurisdictions whose official schedules were verified (`MH`, `KA`, `DL`).
 * - ZERO fabricated rules for the other 22+ pending Indian States/UTs.
 * - Registration fees are modeled as SEPARATE `REGISTRATION_FEE` rules from `STAMP_DUTY` rules.
 * - Dry-run equivalence blueprint only — NEVER writes automatically to production MongoDB Atlas.
 */

export const VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES: readonly VersionedStampDutyRule[] = [
  // 1. MAHARASHTRA — Mumbai MCGM Stamp Duty
  {
    id: "vrule_mh_mcgm_stamp_v1",
    ruleCode: "MH_MUMBAI_MCGM_STAMP_2022",
    stateCode: "MH",
    stateName: "Maharashtra",
    subJurisdictionCode: "MUMBAI_MCGM",
    subJurisdictionLabel: "Mumbai (MCGM Municipal Limits)",
    chargeType: "STAMP_DUTY",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Ready Reckoner (ASR) Value",
    formula: {
      kind: "PERCENTAGE",
      ratePercent: 5,
      additionalComponents: [
        { label: "Metro Cess Surcharge", ratePercent: 1, appliesTo: "CHARGEABLE_VALUE" },
      ],
      concessions: [
        {
          code: "MH_WOMEN_RES_1PCT",
          label: "1% Women Residential Concession",
          buyerCategory: "FEMALE_SOLE",
          propertyCategory: "RESIDENTIAL",
          deltaPercent: -1,
        },
      ],
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2022-04-01",
    effectiveTo: null,
    officialDepartmentName:
      "Inspector General of Registration & Controller of Stamps (IGR Maharashtra)",
    officialSourceUrl: "https://www.igrmaharashtra.gov.in",
    officialReferenceCitation:
      "Maharashtra Stamp Act Article 25 + 1% Metro Cess (w.e.f. 2022-04-01) + 1% Women Residential Concession (2021-04-01, resale restriction deleted 2023-05-26)",
    sourceVerificationDate: "2026-11-25",
    exclusions: [
      "GST on under-construction residential/commercial properties",
      "Document handling / DHC / e-SBTR bank charges",
      "Legal drafting, franking, society transfer fees, and brokerage",
    ],
    legalNotes:
      "Sole female residential purchaser receives 1% concession on base stamp duty; adding a male co-owner forfeits the rebate.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  // 2. MAHARASHTRA — Pune / Thane / Navi Mumbai / Nagpur Municipal Corp Stamp Duty
  {
    id: "vrule_mh_corp_stamp_v1",
    ruleCode: "MH_PUNE_THANE_CORP_STAMP_2022",
    stateCode: "MH",
    stateName: "Maharashtra",
    subJurisdictionCode: "PUNE_THANE_NAGPUR_CORP",
    subJurisdictionLabel: "Pune / Thane / Navi Mumbai / Nagpur (Municipal Corp)",
    chargeType: "STAMP_DUTY",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Ready Reckoner (ASR) Value",
    formula: {
      kind: "PERCENTAGE",
      ratePercent: 5,
      additionalComponents: [
        { label: "Metro Cess Surcharge", ratePercent: 1, appliesTo: "CHARGEABLE_VALUE" },
        { label: "Local Body Tax (LBT) Surcharge", ratePercent: 1, appliesTo: "CHARGEABLE_VALUE" },
      ],
      concessions: [
        {
          code: "MH_WOMEN_RES_1PCT",
          label: "1% Women Residential Concession",
          buyerCategory: "FEMALE_SOLE",
          propertyCategory: "RESIDENTIAL",
          deltaPercent: -1,
        },
      ],
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2022-04-01",
    effectiveTo: null,
    officialDepartmentName:
      "Inspector General of Registration & Controller of Stamps (IGR Maharashtra)",
    officialSourceUrl: "https://www.igrmaharashtra.gov.in",
    officialReferenceCitation:
      "Maharashtra Stamp Act Article 25 + 1% Metro Cess + 1% LBT + 1% Women Residential Concession",
    sourceVerificationDate: "2026-11-25",
    exclusions: [
      "GST on under-construction properties",
      "Document handling / e-SBTR bank charges",
    ],
    legalNotes: "Includes 1% LBT applicable within notified Municipal Corporation limits.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  // 3. MAHARASHTRA — Separate Registration Fee (1% capped at ₹30,000)
  {
    id: "vrule_mh_reg_v1",
    ruleCode: "MH_REGISTRATION_FEE_CAP_30K",
    stateCode: "MH",
    stateName: "Maharashtra",
    subJurisdictionCode: "ALL",
    subJurisdictionLabel: "Maharashtra Statewide Registration Schedule",
    chargeType: "REGISTRATION_FEE",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Ready Reckoner (ASR) Value",
    formula: {
      kind: "PERCENTAGE",
      ratePercent: 1,
      maxFeeInr: 30_000,
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2021-04-01",
    effectiveTo: null,
    officialDepartmentName:
      "Inspector General of Registration & Controller of Stamps (IGR Maharashtra)",
    officialSourceUrl: "https://www.igrmaharashtra.gov.in",
    officialReferenceCitation:
      "Maharashtra Registration Table of Fees — 1% capped at ₹30,000 maximum (no gender rebate)",
    sourceVerificationDate: "2026-11-25",
    exclusions: ["Document handling charges (DHC)"],
    legalNotes: "Registration fee is capped at ₹30,000 for properties valued above ₹30 Lakh.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  // 4. KARNATAKA — Urban Municipal Corporation Stamp Duty (Tiered Slabs + 10% Cess + 2% Surcharge on Duty)
  {
    id: "vrule_ka_urban_stamp_v1",
    ruleCode: "KA_URBAN_STAMP_SLABS",
    stateCode: "KA",
    stateName: "Karnataka",
    subJurisdictionCode: "URBAN_CORPORATION",
    subJurisdictionLabel: "Urban / Municipal Corporation (e.g., Bengaluru BBMP)",
    chargeType: "STAMP_DUTY",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Government Guidance Value",
    formula: {
      kind: "TIERED_SLABS",
      slabs: [
        { maxInclusiveInr: 2_000_000, ratePercent: 2, label: "Base Stamp Duty (2% up to ₹20L)" },
        { maxInclusiveInr: 4_500_000, ratePercent: 3, label: "Base Stamp Duty (3% ₹20L–₹45L)" },
        { maxInclusiveInr: null, ratePercent: 5, label: "Base Stamp Duty (5% above ₹45L)" },
      ],
      additionalComponents: [
        { label: "Statewide Cess on Stamp Duty", ratePercent: 10, appliesTo: "BASE_DUTY" },
        { label: "Urban Local Body Surcharge", ratePercent: 2, appliesTo: "BASE_DUTY" },
      ],
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2020-05-01",
    effectiveTo: null,
    officialDepartmentName:
      "Department of Stamps and Registration, Karnataka (Kaveri Online Services)",
    officialSourceUrl: "https://igr.karnataka.gov.in",
    officialReferenceCitation:
      "Karnataka Stamp Act Article 20 — 2%/3%/5% Value Slabs + 10% Cess + 2% Urban Surcharge on Base Duty",
    sourceVerificationDate: "2026-11-25",
    exclusions: ["GST on under-construction properties", "Kaveri portal scanning/copying fees"],
    legalNotes: "No gender-based stamp duty rebate applies in Karnataka.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  // 5. KARNATAKA — Rural Gram Panchayat Stamp Duty (Tiered Slabs + 10% Cess + 3% Surcharge on Duty)
  {
    id: "vrule_ka_rural_stamp_v1",
    ruleCode: "KA_RURAL_STAMP_SLABS",
    stateCode: "KA",
    stateName: "Karnataka",
    subJurisdictionCode: "RURAL_PANCHAYAT",
    subJurisdictionLabel: "Rural / Gram Panchayat Limits",
    chargeType: "STAMP_DUTY",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Government Guidance Value",
    formula: {
      kind: "TIERED_SLABS",
      slabs: [
        { maxInclusiveInr: 2_000_000, ratePercent: 2, label: "Base Stamp Duty (2% up to ₹20L)" },
        { maxInclusiveInr: 4_500_000, ratePercent: 3, label: "Base Stamp Duty (3% ₹20L–₹45L)" },
        { maxInclusiveInr: null, ratePercent: 5, label: "Base Stamp Duty (5% above ₹45L)" },
      ],
      additionalComponents: [
        { label: "Statewide Cess on Stamp Duty", ratePercent: 10, appliesTo: "BASE_DUTY" },
        { label: "Rural Gram Panchayat Surcharge", ratePercent: 3, appliesTo: "BASE_DUTY" },
      ],
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2020-05-01",
    effectiveTo: null,
    officialDepartmentName:
      "Department of Stamps and Registration, Karnataka (Kaveri Online Services)",
    officialSourceUrl: "https://igr.karnataka.gov.in",
    officialReferenceCitation:
      "Karnataka Stamp Act Article 20 — 2%/3%/5% Value Slabs + 10% Cess + 3% Rural Surcharge on Base Duty",
    sourceVerificationDate: "2026-11-25",
    exclusions: ["GST on under-construction properties", "Kaveri portal scanning/copying fees"],
    legalNotes: "3% Gram Panchayat surcharge applies outside municipal corporation boundaries.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  // 6. KARNATAKA — Historical Registration Fee (1% prior to 2025-08-31) + Current (2% w.e.f. 2025-08-31)
  {
    id: "vrule_ka_reg_v1_historical",
    ruleCode: "KA_REGISTRATION_FEE_1PCT_PRE_2025",
    stateCode: "KA",
    stateName: "Karnataka",
    subJurisdictionCode: "ALL",
    subJurisdictionLabel: "Karnataka Statewide Registration Schedule (Pre-Aug 2025)",
    chargeType: "REGISTRATION_FEE",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Government Guidance Value",
    formula: { kind: "PERCENTAGE", ratePercent: 1 },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2015-04-01",
    effectiveTo: "2025-08-30",
    supersededByRuleId: "vrule_ka_reg_v2_2025",
    officialDepartmentName:
      "Department of Stamps and Registration, Karnataka (Kaveri Online Services)",
    officialSourceUrl: "https://igr.karnataka.gov.in",
    officialReferenceCitation: "Karnataka Registration Table of Fees (1% prior to RD/46/MNMU/2025)",
    sourceVerificationDate: "2026-11-25",
    exclusions: [],
    legalNotes: "Historical registration fee schedule superseded effective 2025-08-31.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  {
    id: "vrule_ka_reg_v2_2025",
    ruleCode: "KA_REGISTRATION_FEE_2PCT_2025",
    stateCode: "KA",
    stateName: "Karnataka",
    subJurisdictionCode: "ALL",
    subJurisdictionLabel: "Karnataka Statewide Registration Schedule",
    chargeType: "REGISTRATION_FEE",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Government Guidance Value",
    formula: { kind: "PERCENTAGE", ratePercent: 2 },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2025-08-31",
    effectiveTo: null,
    officialDepartmentName:
      "Department of Stamps and Registration, Karnataka (Kaveri Online Services)",
    officialSourceUrl: "https://igr.karnataka.gov.in",
    officialReferenceCitation:
      "Karnataka Notification RD/46/MNMU/2025 — 2% Registration Fee effective 2025-08-31",
    sourceVerificationDate: "2026-11-25",
    exclusions: ["Scanning and copying charges"],
    legalNotes: "Revised statewide registration fee from 1% to 2% effective 31 August 2025.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 2,
  },
  // 7. NCT OF DELHI — Stamp Duty (6% Male / 4% Female / 5% Joint)
  {
    id: "vrule_dl_stamp_v1",
    ruleCode: "DL_GNCTD_STAMP_STANDARD",
    stateCode: "DL",
    stateName: "Delhi (NCT)",
    subJurisdictionCode: "GNCTD_STANDARD",
    subJurisdictionLabel: "NCT of Delhi (Standard Revenue Schedule)",
    chargeType: "STAMP_DUTY",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Notified Circle Rate (Category A–H)",
    formula: {
      kind: "PERCENTAGE",
      ratePercent: 6,
      concessions: [
        {
          code: "DL_FEMALE_4PCT",
          label: "Female Purchaser (4%)",
          buyerCategory: "FEMALE_SOLE",
          overrideRatePercent: 4,
        },
        {
          code: "DL_JOINT_5PCT",
          label: "Joint Male + Female (5%)",
          buyerCategory: "JOINT_MALE_FEMALE",
          overrideRatePercent: 5,
        },
      ],
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2012-01-01",
    effectiveTo: null,
    officialDepartmentName: "Department of Revenue, Government of NCT of Delhi",
    officialSourceUrl: "https://revenue.delhi.gov.in",
    officialReferenceCitation:
      "GNCTD Revenue Department Schedule — 6% Male / 4% Female / 5% Joint Male+Female",
    sourceVerificationDate: "2026-11-25",
    exclusions: [
      "Additional MCD municipal transfer duty surcharge where applicable",
      "GST on under-construction units",
    ],
    legalNotes: "Verify local MCD municipal transfer duty applicability with the Sub-Registrar.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
  // 8. NCT OF DELHI — Separate Registration Fee (1% + ₹100 pasting charge)
  {
    id: "vrule_dl_reg_v1",
    ruleCode: "DL_GNCTD_REG_1PCT_PLUS_100",
    stateCode: "DL",
    stateName: "Delhi (NCT)",
    subJurisdictionCode: "ALL",
    subJurisdictionLabel: "NCT of Delhi Registration Fee Schedule",
    chargeType: "REGISTRATION_FEE",
    transactionType: "SALE",
    propertyCategory: "ANY",
    buyerCategory: "ANY",
    valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
    valuationTermLabel: "Notified Circle Rate (Category A–H)",
    formula: {
      kind: "PERCENTAGE_PLUS_FIXED",
      ratePercent: 1,
      fixedFeeInr: 100,
      fixedFeeLabel: "Statutory Pasting Fee",
    },
    roundingMode: "NEAREST_RUPEE",
    effectiveFrom: "2012-01-01",
    effectiveTo: null,
    officialDepartmentName: "Department of Revenue, Government of NCT of Delhi",
    officialSourceUrl: "https://revenue.delhi.gov.in",
    officialReferenceCitation:
      "GNCTD Registration Fee Schedule — 1% of chargeable value + ₹100 statutory pasting charge",
    sourceVerificationDate: "2026-11-25",
    exclusions: [],
    legalNotes: "Includes statutory ₹100 pasting fee on deed registration.",
    reviewStatus: "VERIFIED",
    publicationStatus: "APPROVED_FOR_PUBLIC",
    version: 1,
  },
];

export interface IndependentStatutoryTestCase {
  id: string;
  description: string;
  sourceUrl: string;
  input: {
    stateCode: string;
    subJurisdictionCode: string;
    transactionValueInr: number;
    guidelineValueInr?: number;
    buyerCategory: BuyerOwnershipCategory;
    propertyCategory: StampDutyPropertyCategory;
    asOfDate: string;
  };
  expectedStampDutyInr: number;
  expectedRegistrationFeeInr: number;
  expectedTotalInr: number;
}

/**
 * Independently derived statutory test cases computed directly from official rate schedules
 * (Phase 43 — NOT generated by calling production functions).
 */
export const INDEPENDENT_STATUTORY_TEST_CASES: readonly IndependentStatutoryTestCase[] = [
  {
    id: "mh-mumbai-male-1cr",
    description: "Mumbai MCGM Male Residential ₹1,00,00,000 -> 5% base (₹5L) + 1% Metro Cess (₹1L) = ₹6L; Reg 1% capped at ₹30,000",
    sourceUrl: "https://www.igrmaharashtra.gov.in",
    input: {
      stateCode: "MH",
      subJurisdictionCode: "MUMBAI_MCGM",
      transactionValueInr: 10_000_000,
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 600_000,
    expectedRegistrationFeeInr: 30_000,
    expectedTotalInr: 630_000,
  },
  {
    id: "mh-mumbai-female-res-1cr",
    description: "Mumbai MCGM Sole Female Residential ₹1,00,00,000 -> 4% base (₹4L) + 1% Metro Cess (₹1L) = ₹5L; Reg capped ₹30,000",
    sourceUrl: "https://www.igrmaharashtra.gov.in",
    input: {
      stateCode: "MH",
      subJurisdictionCode: "MUMBAI_MCGM",
      transactionValueInr: 10_000_000,
      buyerCategory: "FEMALE_SOLE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 500_000,
    expectedRegistrationFeeInr: 30_000,
    expectedTotalInr: 530_000,
  },
  {
    id: "mh-pune-female-comm-20l",
    description: "Pune Corp Sole Female Commercial ₹20,00,000 (concession inapplicable) -> 5%+1%+1% = 7% (₹1,40,000); Reg 1% uncapped (₹20,000)",
    sourceUrl: "https://www.igrmaharashtra.gov.in",
    input: {
      stateCode: "MH",
      subJurisdictionCode: "PUNE_THANE_NAGPUR_CORP",
      transactionValueInr: 2_000_000,
      buyerCategory: "FEMALE_SOLE",
      propertyCategory: "COMMERCIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 140_000,
    expectedRegistrationFeeInr: 20_000,
    expectedTotalInr: 160_000,
  },
  {
    id: "ka-urban-1cr-post-2025",
    description: "Karnataka Urban (BBMP) ₹1,00,00,000 -> 5% (₹5,00,000) + 10% Cess (₹50,000) + 2% Urban Surcharge (₹10,000) = ₹5,60,000; 2% Reg = ₹2,00,000",
    sourceUrl: "https://igr.karnataka.gov.in",
    input: {
      stateCode: "KA",
      subJurisdictionCode: "URBAN_CORPORATION",
      transactionValueInr: 10_000_000,
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 560_000,
    expectedRegistrationFeeInr: 200_000,
    expectedTotalInr: 760_000,
  },
  {
    id: "ka-urban-18l-low-slab",
    description: "Karnataka Urban ₹18,00,000 (<=₹20L 2% slab) -> 2% (₹36,000) + 10% Cess (₹3,600) + 2% Surcharge (₹720) = ₹40,320; 2% Reg = ₹36,000",
    sourceUrl: "https://igr.karnataka.gov.in",
    input: {
      stateCode: "KA",
      subJurisdictionCode: "URBAN_CORPORATION",
      transactionValueInr: 1_800_000,
      buyerCategory: "MALE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 40_320,
    expectedRegistrationFeeInr: 36_000,
    expectedTotalInr: 76_320,
  },
  {
    id: "ka-rural-35l-mid-slab",
    description: "Karnataka Rural ₹35,00,000 (3% slab) -> 3% (₹1,05,000) + 10% Cess (₹10,500) + 3% Rural Surcharge (₹3,150) = ₹1,18,650; 2% Reg = ₹70,000",
    sourceUrl: "https://igr.karnataka.gov.in",
    input: {
      stateCode: "KA",
      subJurisdictionCode: "RURAL_PANCHAYAT",
      transactionValueInr: 3_500_000,
      buyerCategory: "FEMALE_SOLE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 118_650,
    expectedRegistrationFeeInr: 70_000,
    expectedTotalInr: 188_650,
  },
  {
    id: "dl-female-1cr-guideline-higher",
    description: "Delhi Sole Female Tx ₹80L vs Circle Rate ₹1Cr -> chargeable ₹1Cr; 4% Stamp (₹4,00,000); Reg 1% + ₹100 = ₹1,00,100",
    sourceUrl: "https://revenue.delhi.gov.in",
    input: {
      stateCode: "DL",
      subJurisdictionCode: "GNCTD_STANDARD",
      transactionValueInr: 8_000_000,
      guidelineValueInr: 10_000_000,
      buyerCategory: "FEMALE_SOLE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 400_000,
    expectedRegistrationFeeInr: 100_100,
    expectedTotalInr: 500_100,
  },
  {
    id: "dl-joint-50l",
    description: "Delhi Joint Male+Female ₹50,00,000 -> 5% Stamp (₹2,50,000); Reg 1% + ₹100 = ₹50,100",
    sourceUrl: "https://revenue.delhi.gov.in",
    input: {
      stateCode: "DL",
      subJurisdictionCode: "GNCTD_STANDARD",
      transactionValueInr: 5_000_000,
      buyerCategory: "JOINT_MALE_FEMALE",
      propertyCategory: "RESIDENTIAL",
      asOfDate: "2026-11-26",
    },
    expectedStampDutyInr: 250_000,
    expectedRegistrationFeeInr: 50_100,
    expectedTotalInr: 300_100,
  },
];

/**
 * Dry-run comparison verifying exact parity between existing static calculator and
 * the new declarative versioned MongoDB rule engine across all independent test cases.
 */
export function compareStaticVsVersionedRuleEngine() {
  const results = INDEPENDENT_STATUTORY_TEST_CASES.map((tc) => {
    const staticOut = calculateStampDutyAndRegistration({
      stateCode: tc.input.stateCode,
      subJurisdictionCode: tc.input.subJurisdictionCode,
      transactionValueInr: tc.input.transactionValueInr,
      guidelineValueInr: tc.input.guidelineValueInr,
      buyerCategory: tc.input.buyerCategory,
      propertyCategory: tc.input.propertyCategory,
    });

    const versionedOut = evaluateVersionedStampDutyRules(
      VERIFIED_VERSIONED_STATIC_EQUIVALENT_RULES,
      {
        stateCode: tc.input.stateCode,
        subJurisdictionCode: tc.input.subJurisdictionCode,
        transactionValueInr: tc.input.transactionValueInr,
        guidelineValueInr: tc.input.guidelineValueInr,
        buyerCategory: tc.input.buyerCategory,
        propertyCategory: tc.input.propertyCategory,
        asOfDate: tc.input.asOfDate,
      }
    );

    const staticMatchesExpected =
      staticOut.stampDutyTotalInr === tc.expectedStampDutyInr &&
      staticOut.registrationFeeInr === tc.expectedRegistrationFeeInr &&
      staticOut.totalStatutoryEstimateInr === tc.expectedTotalInr;

    const versionedMatchesExpected =
      versionedOut.ok &&
      versionedOut.stampDuty.totalInr === tc.expectedStampDutyInr &&
      versionedOut.registrationFee.totalInr === tc.expectedRegistrationFeeInr &&
      versionedOut.totalStatutoryEstimateInr === tc.expectedTotalInr;

    const exactParity =
      staticMatchesExpected &&
      versionedMatchesExpected &&
      versionedOut.ok &&
      staticOut.totalStatutoryEstimateInr === versionedOut.totalStatutoryEstimateInr;

    return {
      id: tc.id,
      stateCode: tc.input.stateCode,
      expectedTotalInr: tc.expectedTotalInr,
      staticTotalInr: staticOut.totalStatutoryEstimateInr,
      versionedTotalInr: versionedOut.ok ? versionedOut.totalStatutoryEstimateInr : null,
      exactParity,
    };
  });

  return {
    totalCases: results.length,
    passedCases: results.filter((r) => r.exactParity).length,
    disagreements: results.filter((r) => !r.exactParity),
    results,
  };
}

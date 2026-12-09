/**
 * Verified Indian State Stamp Duty, Registration Fee & Property Buying Cost Engine
 * (UI-15 Phases 15–20 & 39)
 *
 * STRICT REGULATORY INTEGRITY RULES:
 * - ONLY jurisdictions whose current statutory rates, registration fee structures, gender conditions,
 *   and official government portal references were explicitly verified are marked `VERIFIED`.
 * - All other Indian States/Union Territories are explicitly marked `PENDING_OFFICIAL_VERIFICATION`
 *   and NEVER output fabricated percentages or silently treat missing statutory rules as ₹0.
 * - Circle Rate / Ready Reckoner / Guidance Value is NEVER invented; if entered by the user,
 *   chargeable value uses max(transactionValue, guidelineValue). If omitted, an explicit valuation
 *   disclosure reminds the user that final statutory duty uses the higher of deed value or notified value.
 */

export type RuleVerificationStatus = "VERIFIED" | "PENDING_OFFICIAL_VERIFICATION";

export type BuyerOwnershipCategory = "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE";
export type StampDutyPropertyCategory = "RESIDENTIAL" | "COMMERCIAL";

export interface JurisdictionSubOption {
  code: string;
  label: string;
  description: string;
}

export interface OfficialStampDutyJurisdiction {
  stateCode: string;
  stateName: string;
  reviewStatus: RuleVerificationStatus;
  officialDepartmentName: string | null;
  officialSourceUrl: string | null;
  effectiveDateNote: string | null;
  lastVerifiedDate: string | null;
  valuationTermLabel: string; // e.g., "Ready Reckoner Value", "Government Guidance Value", "Circle Rate"
  supportsBuyerGender: boolean;
  supportsPropertyCategory: boolean;
  subJurisdictions: readonly JurisdictionSubOption[];
  notIncludedItems: readonly string[];
  legalSummary: string;
}

/**
 * Verified Indian Jurisdictions (Explicitly sourced against State Registration Dept portals)
 * plus all remaining States/UTs honestly flagged as Pending Official Verification.
 */
export const STAMP_DUTY_JURISDICTION_REGISTRY: readonly OfficialStampDutyJurisdiction[] = [
  {
    stateCode: "MH",
    stateName: "Maharashtra",
    reviewStatus: "VERIFIED",
    officialDepartmentName:
      "Inspector General of Registration & Controller of Stamps (IGR Maharashtra)",
    officialSourceUrl: "https://www.igrmaharashtra.gov.in",
    effectiveDateNote:
      "Women's 1% residential concession effective 2021-04-01 (resale restriction deleted 2023-05-26); 1% Metro Cess effective 2022-04-01; ₹30,000 Registration Fee cap under Maharashtra Registration Table of Fees.",
    lastVerifiedDate: "2026-11-25",
    valuationTermLabel: "Ready Reckoner (ASR) Value",
    supportsBuyerGender: true,
    supportsPropertyCategory: true,
    subJurisdictions: [
      {
        code: "MUMBAI_MCGM",
        label: "Mumbai (MCGM Municipal Limits)",
        description: "5% Base Stamp Duty + 1% Metro Cess (4% + 1% for sole female residential buyer)",
      },
      {
        code: "PUNE_THANE_NAGPUR_CORP",
        label: "Pune / Thane / Navi Mumbai / Nagpur (Municipal Corp)",
        description: "5% Base Stamp Duty + 1% Metro Cess + 1% LBT (1% less for sole female residential buyer)",
      },
    ],
    notIncludedItems: [
      "GST on under-construction residential/commercial properties",
      "Document handling / DHC / e-SBTR bank charges",
      "Legal drafting, franking, society transfer fees, and brokerage",
    ],
    legalSummary:
      "Maharashtra levies base stamp duty plus applicable Metro Cess / Local Body Tax on the higher of Agreement Value or Ready Reckoner Value. A 1% women's stamp duty concession applies strictly to residential properties purchased exclusively in female name(s) — adding a male co-owner forfeits the rebate. Registration fee is 1% capped at ₹30,000 (above ₹30 Lakh) with no gender rebate.",
  },
  {
    stateCode: "KA",
    stateName: "Karnataka",
    reviewStatus: "VERIFIED",
    officialDepartmentName:
      "Department of Stamps and Registration, Karnataka (Kaveri Online Services)",
    officialSourceUrl: "https://igr.karnataka.gov.in",
    effectiveDateNote:
      "Registration Fee revised from 1% to 2% effective 2025-08-31 (Notification RD/46/MNMU/2025); Slab Stamp Duty (2% / 3% / 5%) + 10% Cess + 2% Urban / 3% Rural Surcharge on Stamp Duty.",
    lastVerifiedDate: "2026-11-25",
    valuationTermLabel: "Government Guidance Value",
    supportsBuyerGender: false,
    supportsPropertyCategory: true,
    subJurisdictions: [
      {
        code: "URBAN_CORPORATION",
        label: "Urban / Municipal Corporation (e.g., Bengaluru BBMP)",
        description: "Slab Stamp Duty + 10% Statewide Cess + 2% Urban Surcharge on stamp duty; 2% Registration Fee",
      },
      {
        code: "RURAL_PANCHAYAT",
        label: "Rural / Gram Panchayat Limits",
        description: "Slab Stamp Duty + 10% Statewide Cess + 3% Rural Surcharge on stamp duty; 2% Registration Fee",
      },
    ],
    notIncludedItems: [
      "GST on under-construction properties",
      "Scanning, copying, and Kaveri portal processing fees",
      "Legal verification, khata transfer, and brokerage charges",
    ],
    legalSummary:
      "Karnataka applies slab-based base stamp duty (2% up to ₹20L, 3% ₹20L–₹45L, 5% above ₹45L) on the higher of Agreement Value or Guidance Value, plus a 10% Cess and 2% Urban (or 3% Rural) Surcharge calculated on the stamp duty amount. Registration fee is 2% effective August 31, 2025.",
  },
  {
    stateCode: "DL",
    stateName: "Delhi (NCT)",
    reviewStatus: "VERIFIED",
    officialDepartmentName:
      "Department of Revenue, Government of NCT of Delhi",
    officialSourceUrl: "https://revenue.delhi.gov.in",
    effectiveDateNote:
      "Current Delhi Stamp & Registration schedule published by Revenue Department, GNCTD (6% Male / 4% Female / 5% Joint Male+Female; 1% Registration Fee + ₹100 pasting charge).",
    lastVerifiedDate: "2026-11-25",
    valuationTermLabel: "Notified Circle Rate (Category A–H)",
    supportsBuyerGender: true,
    supportsPropertyCategory: false,
    subJurisdictions: [
      {
        code: "GNCTD_STANDARD",
        label: "NCT of Delhi (Standard Revenue Schedule)",
        description: "Base State Stamp Duty (6% Male, 4% Female, 5% Joint) + 1% Registration Fee + ₹100 pasting",
      },
    ],
    notIncludedItems: [
      "Additional MCD municipal transfer duty surcharge (where applicable above ₹25 Lakh under local municipal corporation jurisdiction — verify with Sub-Registrar)",
      "GST on under-construction units (if applicable)",
      "Advocate drafting, e-Stamp convenience fees, and brokerage",
    ],
    legalSummary:
      "NCT of Delhi levies stamp duty on the higher of consideration value or Circle Rate: 6% for Male buyers, 4% for Female buyers, and 5% for Joint (Male + Female) ownership. Registration fee is 1% plus a ₹100 pasting fee. Confirm local MCD transfer duty surcharge applicability before execution.",
  },
  // Remaining States & UTs — Explicitly Pending Official Verification (NO fabricated defaults!)
  ...[
    ["HR", "Haryana"],
    ["UP", "Uttar Pradesh"],
    ["TN", "Tamil Nadu"],
    ["TS", "Telangana"],
    ["GJ", "Gujarat"],
    ["WB", "West Bengal"],
    ["RJ", "Rajasthan"],
    ["KL", "Kerala"],
    ["AP", "Andhra Pradesh"],
    ["MP", "Madhya Pradesh"],
    ["PB", "Punjab"],
    ["GA", "Goa"],
    ["UK", "Uttarakhand"],
    ["HP", "Himachal Pradesh"],
    ["OR", "Odisha"],
    ["BR", "Bihar"],
    ["JH", "Jharkhand"],
    ["CG", "Chhattisgarh"],
    ["AS", "Assam"],
    ["CH", "Chandigarh (UT)"],
    ["JK", "Jammu & Kashmir (UT)"],
    ["PY", "Puducherry (UT)"],
  ].map(
    ([code, name]): OfficialStampDutyJurisdiction => ({
      stateCode: code!,
      stateName: name!,
      reviewStatus: "PENDING_OFFICIAL_VERIFICATION",
      officialDepartmentName: null,
      officialSourceUrl: null,
      effectiveDateNote: null,
      lastVerifiedDate: null,
      valuationTermLabel: "Notified Circle / Guideline Value",
      supportsBuyerGender: false,
      supportsPropertyCategory: false,
      subJurisdictions: [],
      notIncludedItems: [
        "Official state stamp duty and registration rules are pending verification",
      ],
      legalSummary: `Verified official stamp duty and registration rules for ${name} are not yet enabled on property25. Do not assume ₹0 statutory charges — confirm current rates with the ${name} Stamp & Registration Department or use Manual Rate Entry mode for personal budgeting.`,
    })
  ),
];

const JURISDICTION_MAP = new Map<string, OfficialStampDutyJurisdiction>(
  STAMP_DUTY_JURISDICTION_REGISTRY.map((j) => [j.stateCode, j])
);

export function getJurisdictionByCode(stateCode: string): OfficialStampDutyJurisdiction | null {
  return JURISDICTION_MAP.get(stateCode.trim().toUpperCase()) ?? null;
}

export function findStateCodeByStateName(stateName?: string | null): string | null {
  if (!stateName) return null;
  const clean = stateName.trim().toLowerCase();
  const match = STAMP_DUTY_JURISDICTION_REGISTRY.find(
    (j) =>
      j.stateName.toLowerCase() === clean ||
      j.stateName.toLowerCase().startsWith(clean) ||
      (clean === "delhi" && j.stateCode === "DL")
  );
  return match?.stateCode ?? null;
}

export interface StampDutyCalculationInput {
  stateCode: string;
  subJurisdictionCode?: string;
  transactionValueInr: number;
  guidelineValueInr?: number | null;
  buyerCategory?: BuyerOwnershipCategory;
  propertyCategory?: StampDutyPropertyCategory;
}

export interface StampDutyLineBreakdown {
  label: string;
  rateDescription: string;
  amountInr: number;
}

export interface StampDutyCalculationResult {
  status: "OFFICIAL_RULE_ESTIMATE" | "UNAVAILABLE_PENDING_VERIFICATION";
  jurisdiction: OfficialStampDutyJurisdiction;
  subJurisdictionLabel: string | null;
  transactionValueInr: number;
  guidelineValueInr: number | null;
  chargeableValueInr: number;
  chargeableValueBasis:
    | "HIGHER_OF_TRANSACTION_AND_GUIDELINE"
    | "TRANSACTION_VALUE_GUIDELINE_NOT_ENTERED";
  valuationWarning: string | null;
  stampDutyTotalInr: number | null;
  stampDutyEffectivePct: number | null;
  stampDutyBreakdown: StampDutyLineBreakdown[];
  registrationFeeInr: number | null;
  registrationFeeBasis: string | null;
  registrationCapApplied: boolean;
  totalStatutoryEstimateInr: number | null;
  conditionsUsed: string[];
  disclaimer: string;
}

export function calculateStampDutyAndRegistration(
  input: StampDutyCalculationInput
): StampDutyCalculationResult {
  const jurisdiction = getJurisdictionByCode(input.stateCode);
  if (!jurisdiction) {
    throw new Error("Selected state or union territory is not recognized.");
  }

  const txVal = Number(input.transactionValueInr);
  if (!Number.isFinite(txVal) || txVal <= 0) {
    throw new Error("Transaction value must be greater than zero.");
  }

  const guideVal =
    input.guidelineValueInr !== null &&
    input.guidelineValueInr !== undefined &&
    Number.isFinite(Number(input.guidelineValueInr)) &&
    Number(input.guidelineValueInr) > 0
      ? Number(input.guidelineValueInr)
      : null;

  const chargeableValue = guideVal !== null ? Math.max(txVal, guideVal) : txVal;
  const chargeableValueBasis =
    guideVal !== null
      ? "HIGHER_OF_TRANSACTION_AND_GUIDELINE"
      : "TRANSACTION_VALUE_GUIDELINE_NOT_ENTERED";

  const valuationWarning =
    guideVal === null
      ? `${jurisdiction.valuationTermLabel} was not entered. Statutory stamp duty is assessed on the higher of agreement value or official ${jurisdiction.valuationTermLabel} — if official valuation exceeds your entered price, actual duty will be higher.`
      : guideVal > txVal
        ? `Entered ${jurisdiction.valuationTermLabel} (₹${Math.round(guideVal).toLocaleString("en-IN")}) exceeds transaction value; statutory estimate is computed on ${jurisdiction.valuationTermLabel}.`
        : null;

  const standardDisclaimer =
    "Indicative statutory estimate only — not a legal quotation or official e-Challan. Final stamp duty and registration charges depend on Sub-Registrar valuation, property classification, local cess notifications, and exemptions in force on the date of execution.";

  if (jurisdiction.reviewStatus !== "VERIFIED") {
    return {
      status: "UNAVAILABLE_PENDING_VERIFICATION",
      jurisdiction,
      subJurisdictionLabel: null,
      transactionValueInr: Math.round(txVal),
      guidelineValueInr: guideVal ? Math.round(guideVal) : null,
      chargeableValueInr: Math.round(chargeableValue),
      chargeableValueBasis,
      valuationWarning,
      stampDutyTotalInr: null,
      stampDutyEffectivePct: null,
      stampDutyBreakdown: [],
      registrationFeeInr: null,
      registrationFeeBasis: null,
      registrationCapApplied: false,
      totalStatutoryEstimateInr: null,
      conditionsUsed: [],
      disclaimer: standardDisclaimer,
    };
  }

  const buyer = input.buyerCategory ?? "MALE";
  const propCat = input.propertyCategory ?? "RESIDENTIAL";

  // 1. MAHARASHTRA (IGR Maharashtra verified rule)
  if (jurisdiction.stateCode === "MH") {
    const subCode =
      input.subJurisdictionCode === "PUNE_THANE_NAGPUR_CORP"
        ? "PUNE_THANE_NAGPUR_CORP"
        : "MUMBAI_MCGM";
    const subMeta = jurisdiction.subJurisdictions.find((s) => s.code === subCode)!;
    const isFemaleResidentialConcession =
      buyer === "FEMALE_SOLE" && propCat === "RESIDENTIAL";

    const baseDutyPct = isFemaleResidentialConcession ? 4 : 5;
    const metroCessPct = 1;
    const lbtPct = subCode === "PUNE_THANE_NAGPUR_CORP" ? 1 : 0;

    const baseDutyInr = Math.round((chargeableValue * baseDutyPct) / 100);
    const metroCessInr = Math.round((chargeableValue * metroCessPct) / 100);
    const lbtInr = lbtPct > 0 ? Math.round((chargeableValue * lbtPct) / 100) : 0;
    const stampDutyTotalInr = baseDutyInr + metroCessInr + lbtInr;
    const totalDutyPct = baseDutyPct + metroCessPct + lbtPct;

    const rawRegFee = Math.round(chargeableValue * 0.01);
    const registrationCapApplied = rawRegFee > 30000;
    const registrationFeeInr = Math.min(30000, rawRegFee);

    const breakdown: StampDutyLineBreakdown[] = [
      {
        label: isFemaleResidentialConcession
          ? "Base Stamp Duty (with 1% Women Residential Concession)"
          : "Base Stamp Duty",
        rateDescription: `${baseDutyPct}% of chargeable value`,
        amountInr: baseDutyInr,
      },
      {
        label: "Metro Cess Surcharge",
        rateDescription: `${metroCessPct}% of chargeable value`,
        amountInr: metroCessInr,
      },
    ];
    if (lbtPct > 0) {
      breakdown.push({
        label: "Local Body Tax (LBT) Surcharge",
        rateDescription: `${lbtPct}% of chargeable value`,
        amountInr: lbtInr,
      });
    }

    const conditionsUsed = [
      subMeta.label,
      `Property Category: ${propCat === "RESIDENTIAL" ? "Residential" : "Commercial"}`,
      buyer === "FEMALE_SOLE"
        ? propCat === "RESIDENTIAL"
          ? "Buyer: Sole Female Purchaser (1% Residential Concession Applied)"
          : "Buyer: Sole Female Purchaser (Concession inapplicable to Commercial property)"
        : buyer === "JOINT_MALE_FEMALE"
          ? "Buyer: Joint Male + Female (1% Women Concession forfeited when male co-owner included)"
          : "Buyer: Male / Standard",
    ];

    return {
      status: "OFFICIAL_RULE_ESTIMATE",
      jurisdiction,
      subJurisdictionLabel: subMeta.label,
      transactionValueInr: Math.round(txVal),
      guidelineValueInr: guideVal ? Math.round(guideVal) : null,
      chargeableValueInr: Math.round(chargeableValue),
      chargeableValueBasis,
      valuationWarning,
      stampDutyTotalInr,
      stampDutyEffectivePct: totalDutyPct,
      stampDutyBreakdown: breakdown,
      registrationFeeInr,
      registrationFeeBasis: registrationCapApplied
        ? "1% of chargeable value, capped at ₹30,000 maximum"
        : "1% of chargeable value (statutory ceiling ₹30,000)",
      registrationCapApplied,
      totalStatutoryEstimateInr: stampDutyTotalInr + registrationFeeInr,
      conditionsUsed,
      disclaimer: standardDisclaimer,
    };
  }

  // 2. KARNATAKA (Department of Stamps & Registration Karnataka — RD/46/MNMU/2025)
  if (jurisdiction.stateCode === "KA") {
    const subCode =
      input.subJurisdictionCode === "RURAL_PANCHAYAT"
        ? "RURAL_PANCHAYAT"
        : "URBAN_CORPORATION";
    const subMeta = jurisdiction.subJurisdictions.find((s) => s.code === subCode)!;

    const baseDutyPct =
      chargeableValue <= 2_000_000 ? 2 : chargeableValue <= 4_500_000 ? 3 : 5;
    const baseDutyExact = (chargeableValue * baseDutyPct) / 100;
    const cessExact = baseDutyExact * 0.1; // 10% on stamp duty
    const surchargePctOnDuty = subCode === "URBAN_CORPORATION" ? 2 : 3;
    const surchargeExact = baseDutyExact * (surchargePctOnDuty / 100);

    const baseDutyInr = Math.round(baseDutyExact);
    const cessInr = Math.round(cessExact);
    const surchargeInr = Math.round(surchargeExact);
    const stampDutyTotalInr = baseDutyInr + cessInr + surchargeInr;
    const effectiveStampPct =
      Math.round((stampDutyTotalInr / chargeableValue) * 10000) / 100;

    // 2% registration fee effective Aug 31, 2025
    const registrationFeeInr = Math.round(chargeableValue * 0.02);

    const breakdown: StampDutyLineBreakdown[] = [
      {
        label: `Base Stamp Duty (${baseDutyPct}% Value Slab)`,
        rateDescription: `${baseDutyPct}% of chargeable value`,
        amountInr: baseDutyInr,
      },
      {
        label: "Statewide Cess on Stamp Duty",
        rateDescription: "10% of Base Stamp Duty",
        amountInr: cessInr,
      },
      {
        label:
          subCode === "URBAN_CORPORATION"
            ? "Urban Local Body Surcharge"
            : "Rural Gram Panchayat Surcharge",
        rateDescription: `${surchargePctOnDuty}% of Base Stamp Duty`,
        amountInr: surchargeInr,
      },
    ];

    return {
      status: "OFFICIAL_RULE_ESTIMATE",
      jurisdiction,
      subJurisdictionLabel: subMeta.label,
      transactionValueInr: Math.round(txVal),
      guidelineValueInr: guideVal ? Math.round(guideVal) : null,
      chargeableValueInr: Math.round(chargeableValue),
      chargeableValueBasis,
      valuationWarning,
      stampDutyTotalInr,
      stampDutyEffectivePct: effectiveStampPct,
      stampDutyBreakdown: breakdown,
      registrationFeeInr,
      registrationFeeBasis:
        "2% of chargeable value (revised effective 31 Aug 2025 under Karnataka Registration Fee Table)",
      registrationCapApplied: false,
      totalStatutoryEstimateInr: stampDutyTotalInr + registrationFeeInr,
      conditionsUsed: [
        subMeta.label,
        `Value Slab: ${chargeableValue <= 2_000_000 ? "Up to ₹20 Lakh (2%)" : chargeableValue <= 4_500_000 ? "₹20 Lakh – ₹45 Lakh (3%)" : "Above ₹45 Lakh (5%)"}`,
        "No gender-based stamp duty rebate in Karnataka",
      ],
      disclaimer: standardDisclaimer,
    };
  }

  // 3. NCT OF DELHI (Department of Revenue, GNCTD)
  const subMeta = jurisdiction.subJurisdictions[0]!;
  const dutyPct =
    buyer === "FEMALE_SOLE" ? 4 : buyer === "JOINT_MALE_FEMALE" ? 5 : 6;
  const stampDutyTotalInr = Math.round((chargeableValue * dutyPct) / 100);
  const regPercentFee = Math.round(chargeableValue * 0.01);
  const pastingFee = 100;
  const registrationFeeInr = regPercentFee + pastingFee;

  return {
    status: "OFFICIAL_RULE_ESTIMATE",
    jurisdiction,
    subJurisdictionLabel: subMeta.label,
    transactionValueInr: Math.round(txVal),
    guidelineValueInr: guideVal ? Math.round(guideVal) : null,
    chargeableValueInr: Math.round(chargeableValue),
    chargeableValueBasis,
    valuationWarning,
    stampDutyTotalInr,
    stampDutyEffectivePct: dutyPct,
    stampDutyBreakdown: [
      {
        label: "NCT of Delhi Stamp Duty",
        rateDescription: `${dutyPct}% of chargeable value`,
        amountInr: stampDutyTotalInr,
      },
    ],
    registrationFeeInr,
    registrationFeeBasis: "1% of chargeable value + ₹100 statutory pasting fee",
    registrationCapApplied: false,
    totalStatutoryEstimateInr: stampDutyTotalInr + registrationFeeInr,
    conditionsUsed: [
      subMeta.label,
      buyer === "FEMALE_SOLE"
        ? "Buyer: Female Purchaser (4%)"
        : buyer === "JOINT_MALE_FEMALE"
          ? "Buyer: Joint Male + Female (5%)"
          : "Buyer: Male Purchaser (6%)",
    ],
    disclaimer: standardDisclaimer,
  };
}

// ---------------------------------------------------------------------------
// PHASE 15 — COMPLETE PROPERTY BUYING COST BREAKDOWN
// ---------------------------------------------------------------------------

export type CostItemSourceTag =
  | "PROPERTY_VALUE"
  | "OFFICIAL_RULE_ESTIMATE"
  | "USER_ENTERED"
  | "UNAVAILABLE";

export interface BuyingCostLineItem {
  id: string;
  label: string;
  amountInr: number | null;
  sourceTag: CostItemSourceTag;
  note: string;
}

export interface PropertyBuyingCostInput {
  propertyPriceInr: number;
  stateCode: string;
  subJurisdictionCode?: string;
  buyerCategory?: BuyerOwnershipCategory;
  propertyCategory?: StampDutyPropertyCategory;
  guidelineValueInr?: number | null;
  useManualStatutoryRates?: boolean;
  manualStampDutyPct?: number | null;
  manualRegistrationPct?: number | null;
  brokeragePct: number;
  loanAmountInr: number;
  loanProcessingFeePct: number;
  legalAndMiscChargesInr: number;
  gstPct: number; // Optional user-entered GST (e.g., 0% ready-to-move, 5% under-construction)
}

export interface PropertyBuyingCostResult {
  propertyPriceInr: number;
  stampDutyResult: StampDutyCalculationResult;
  statutoryAvailable: boolean;
  statutoryTotalInr: number | null;
  userEnteredExtraChargesInr: number;
  totalEstimatedAcquisitionCostInr: number;
  hasExcludedUnavailableStatutory: boolean;
  loanAmountInr: number;
  downPaymentOnPropertyInr: number;
  estimatedUpfrontCashRequiredInr: number;
  lineItems: BuyingCostLineItem[];
  disclosure: string;
}

export function calculatePropertyBuyingCost(
  input: PropertyBuyingCostInput
): PropertyBuyingCostResult {
  const price = Number(input.propertyPriceInr);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property price must be greater than zero.");
  }

  const loanAmount = Math.min(price, Math.max(0, Number(input.loanAmountInr || 0)));
  const downPaymentOnProperty = Math.max(0, price - loanAmount);
  const brokeragePct = Math.max(0, Math.min(10, Number(input.brokeragePct || 0)));
  const procPct = Math.max(0, Math.min(5, Number(input.loanProcessingFeePct || 0)));
  const gstPct = Math.max(0, Math.min(18, Number(input.gstPct || 0)));
  const legalMisc = Math.max(0, Number(input.legalAndMiscChargesInr || 0));

  const stampDutyResult = calculateStampDutyAndRegistration({
    stateCode: input.stateCode,
    subJurisdictionCode: input.subJurisdictionCode,
    transactionValueInr: price,
    guidelineValueInr: input.guidelineValueInr,
    buyerCategory: input.buyerCategory,
    propertyCategory: input.propertyCategory,
  });

  const lineItems: BuyingCostLineItem[] = [
    {
      id: "property-price",
      label: "Property Agreement Price",
      amountInr: Math.round(price),
      sourceTag: "PROPERTY_VALUE",
      note: "Entered or listing-disclosed base property price",
    },
  ];

  let statutoryAvailable = false;
  let statutoryTotalInr: number | null = null;
  let hasExcludedUnavailableStatutory = false;

  if (
    !input.useManualStatutoryRates &&
    stampDutyResult.status === "OFFICIAL_RULE_ESTIMATE" &&
    stampDutyResult.stampDutyTotalInr !== null &&
    stampDutyResult.registrationFeeInr !== null
  ) {
    statutoryAvailable = true;
    statutoryTotalInr =
      stampDutyResult.stampDutyTotalInr + stampDutyResult.registrationFeeInr;
    lineItems.push(
      {
        id: "stamp-duty",
        label: `Stamp Duty (${stampDutyResult.jurisdiction.stateName})`,
        amountInr: stampDutyResult.stampDutyTotalInr,
        sourceTag: "OFFICIAL_RULE_ESTIMATE",
        note: `${stampDutyResult.stampDutyEffectivePct}% effective under verified ${stampDutyResult.jurisdiction.stateName} rule`,
      },
      {
        id: "registration-fee",
        label: `Registration Fee (${stampDutyResult.jurisdiction.stateName})`,
        amountInr: stampDutyResult.registrationFeeInr,
        sourceTag: "OFFICIAL_RULE_ESTIMATE",
        note: stampDutyResult.registrationFeeBasis ?? "Verified statutory registration charge",
      }
    );
  } else if (
    input.useManualStatutoryRates &&
    input.manualStampDutyPct !== null &&
    input.manualStampDutyPct !== undefined &&
    Number.isFinite(input.manualStampDutyPct) &&
    input.manualStampDutyPct >= 0
  ) {
    const manualStamp = Math.round((price * input.manualStampDutyPct) / 100);
    const manualRegPct =
      input.manualRegistrationPct !== null &&
      input.manualRegistrationPct !== undefined &&
      Number.isFinite(input.manualRegistrationPct) &&
      input.manualRegistrationPct >= 0
        ? input.manualRegistrationPct
        : 0;
    const manualReg = Math.round((price * manualRegPct) / 100);
    statutoryAvailable = true;
    statutoryTotalInr = manualStamp + manualReg;
    lineItems.push(
      {
        id: "stamp-duty-manual",
        label: `Stamp Duty (Manual ${input.manualStampDutyPct}%)`,
        amountInr: manualStamp,
        sourceTag: "USER_ENTERED",
        note: "Manually entered rate for personal budgeting — verify with state department",
      },
      {
        id: "registration-manual",
        label: `Registration Fee (Manual ${manualRegPct}%)`,
        amountInr: manualReg,
        sourceTag: "USER_ENTERED",
        note: "Manually entered rate for personal budgeting",
      }
    );
  } else {
    hasExcludedUnavailableStatutory = true;
    lineItems.push(
      {
        id: "stamp-duty-unavailable",
        label: `Stamp Duty (${stampDutyResult.jurisdiction.stateName})`,
        amountInr: null,
        sourceTag: "UNAVAILABLE",
        note: "Official state rule pending verification — NOT treated as ₹0",
      },
      {
        id: "registration-unavailable",
        label: `Registration Fee (${stampDutyResult.jurisdiction.stateName})`,
        amountInr: null,
        sourceTag: "UNAVAILABLE",
        note: "Official state rule pending verification — NOT treated as ₹0",
      }
    );
  }

  const brokerageInr = Math.round((price * brokeragePct) / 100);
  const gstInr = Math.round((price * gstPct) / 100);
  const procFeeInr = Math.round((loanAmount * procPct) / 100);

  if (gstInr > 0) {
    lineItems.push({
      id: "gst",
      label: `GST (${gstPct}% User-Entered)`,
      amountInr: gstInr,
      sourceTag: "USER_ENTERED",
      note: "Applicable typically on under-construction properties (0% on ready-to-move with OC)",
    });
  }
  if (brokerageInr > 0) {
    lineItems.push({
      id: "brokerage",
      label: `Brokerage / Advisory (${brokeragePct}%)`,
      amountInr: brokerageInr,
      sourceTag: "USER_ENTERED",
      note: "User-entered brokerage assumption (0% on direct owner/developer sales)",
    });
  }
  if (procFeeInr > 0) {
    lineItems.push({
      id: "loan-processing",
      label: `Loan Processing & Valuation (${procPct}% of loan)`,
      amountInr: procFeeInr,
      sourceTag: "USER_ENTERED",
      note: "User-entered upfront lender processing fee",
    });
  }
  if (legalMisc > 0) {
    lineItems.push({
      id: "legal-misc",
      label: "Legal, Society & Other Documented Charges",
      amountInr: Math.round(legalMisc),
      sourceTag: "USER_ENTERED",
      note: "Advocate verification, franking, society share transfer, or parking/club fees",
    });
  }

  const userEnteredExtra = brokerageInr + gstInr + procFeeInr + Math.round(legalMisc);
  const knownChargesTotal = (statutoryTotalInr ?? 0) + userEnteredExtra;
  const totalEstimatedAcquisitionCost = Math.round(price + knownChargesTotal);
  const estimatedUpfrontCashRequired = Math.round(
    downPaymentOnProperty + knownChargesTotal
  );

  return {
    propertyPriceInr: Math.round(price),
    stampDutyResult,
    statutoryAvailable,
    statutoryTotalInr,
    userEnteredExtraChargesInr: userEnteredExtra,
    totalEstimatedAcquisitionCostInr: totalEstimatedAcquisitionCost,
    hasExcludedUnavailableStatutory,
    loanAmountInr: Math.round(loanAmount),
    downPaymentOnPropertyInr: Math.round(downPaymentOnProperty),
    estimatedUpfrontCashRequiredInr: estimatedUpfrontCashRequired,
    lineItems,
    disclosure: hasExcludedUnavailableStatutory
      ? `Total shown excludes unverified ${stampDutyResult.jurisdiction.stateName} stamp duty and registration fees (never assumed ₹0). Enable Manual Rate Entry or confirm with the State Registration Department to budget full upfront funds.`
      : "Buying cost breakdown clearly distinguishes verified statutory estimates from user-entered brokerage, GST, and lender fees. Confirm final government levies and bank charges prior to closing.",
  };
}

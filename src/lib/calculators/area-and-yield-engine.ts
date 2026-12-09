/**
 * Pure Property Area Conversion, Regional Unit Definitions, Price-per-Area &
 * Transparent Gross/Net Rental Yield Engine (UI-15 Phases 21–25)
 *
 * - Exact international foot & metric constants:
 *   1 sq.yd = 9 sq.ft | 1 sq.ft = 0.09290304 sq.m | 1 Acre = 43,560 sq.ft | 1 Hectare = 10,000 sq.m
 * - Regional Indian units (Bigha, Biswa, Katha, Marla, Kanal, Guntha, Ground, Cent) ALWAYS require
 *   an explicit regional definition and NEVER assume one nationwide Bigha or Katha.
 * - Price-per-area enforces explicit area type labels (Carpet vs Built-up vs Super Built-up vs Plot).
 */

export const EXACT_SQM_PER_SQFT = 0.09290304;
export const EXACT_SQFT_PER_SQM = 1 / EXACT_SQM_PER_SQFT; // 10.763910416709722
export const EXACT_SQFT_PER_SQYD = 9;
export const EXACT_SQFT_PER_ACRE = 43560;
export const EXACT_SQFT_PER_HECTARE = 10000 / EXACT_SQM_PER_SQFT; // 107639.10416709722

export type ExtendedAreaUnitCode =
  | "SQFT"
  | "SQM"
  | "SQYD"
  | "ACRE"
  | "HECTARE"
  | "GUNTHA"
  | "GROUND"
  | "CENT"
  | "MARLA_PUNJAB_HARYANA"
  | "KANAL_PUNJAB_HARYANA"
  | "KATHA_WEST_BENGAL"
  | "KATHA_BIHAR_PATNA"
  | "BISWA_UP_PUCCA"
  | "BIGHA_UP_NCR_PUCCA"
  | "BIGHA_RAJASTHAN_PUCCA"
  | "BIGHA_WEST_BENGAL"
  | "BIGHA_HIMACHAL_UTTARAKHAND";

export interface ExtendedAreaUnitMetadata {
  code: ExtendedAreaUnitCode;
  label: string;
  shortLabel: string;
  sqftPerUnit: number;
  regionLabel: string;
  regionNote: string;
  basisDescription: string;
  isRegional: boolean;
}

export const EXTENDED_AREA_UNITS_CATALOG: readonly ExtendedAreaUnitMetadata[] = [
  {
    code: "SQFT",
    label: "Square Feet (sq.ft.)",
    shortLabel: "sq.ft.",
    sqftPerUnit: 1,
    regionLabel: "Pan-India Standard",
    regionNote: "Standard Pan-India residential & RERA unit",
    basisDescription: "Exact international foot (1 sq.ft = 0.09290304 sq.m)",
    isRegional: false,
  },
  {
    code: "SQM",
    label: "Square Metres (sq.m.)",
    shortLabel: "sq.m.",
    sqftPerUnit: EXACT_SQFT_PER_SQM,
    regionLabel: "Metric / RERA Standard",
    regionNote: "Statutory metric measurement under RERA",
    basisDescription: "Exact definition: 1 sq.ft = 0.09290304 sq.m (1 sq.m ≈ 10.7639104 sq.ft)",
    isRegional: false,
  },
  {
    code: "SQYD",
    label: "Square Yards / Gaj (sq.yd.)",
    shortLabel: "sq.yd.",
    sqftPerUnit: EXACT_SQFT_PER_SQYD,
    regionLabel: "Pan-India Standard",
    regionNote: "Common plotted development unit (1 sq.yd = 9 sq.ft exact)",
    basisDescription: "Exact definition: 1 sq.yd = 3 ft × 3 ft = 9 sq.ft",
    isRegional: false,
  },
  {
    code: "ACRE",
    label: "Acres",
    shortLabel: "Acre",
    sqftPerUnit: EXACT_SQFT_PER_ACRE,
    regionLabel: "Pan-India Standard",
    regionNote: "Standard land parcel measurement (43,560 sq.ft exact)",
    basisDescription: "Exact definition: 1 Acre = 43,560 sq.ft = 4,840 sq.yd",
    isRegional: false,
  },
  {
    code: "HECTARE",
    label: "Hectares (ha)",
    shortLabel: "ha",
    sqftPerUnit: EXACT_SQFT_PER_HECTARE,
    regionLabel: "Metric Standard",
    regionNote: "Large land parcels & townships (10,000 sq.m exact)",
    basisDescription: "Exact definition: 1 Hectare = 10,000 sq.m ≈ 107,639.1042 sq.ft",
    isRegional: false,
  },
  {
    code: "GUNTHA",
    label: "Guntha (Maharashtra / Karnataka)",
    shortLabel: "Guntha",
    sqftPerUnit: 1089,
    regionLabel: "Maharashtra, Karnataka, AP & Telangana",
    regionNote: "Verified regional revenue unit (1/40th of an Acre = 33 ft × 33 ft = 1,089 sq.ft).",
    basisDescription: "1 Guntha = 1,089 sq.ft = 121 sq.yd = 1/40 Acre",
    isRegional: true,
  },
  {
    code: "GROUND",
    label: "Ground (Tamil Nadu / Chennai)",
    shortLabel: "Ground",
    sqftPerUnit: 2400,
    regionLabel: "Tamil Nadu (Chennai Metro & Urban)",
    regionNote: "Verified Tamil Nadu urban plot measurement (2,400 sq.ft).",
    basisDescription: "1 Ground = 2,400 sq.ft ≈ 222.9673 sq.m",
    isRegional: true,
  },
  {
    code: "CENT",
    label: "Cent (Kerala / Tamil Nadu)",
    shortLabel: "Cent",
    sqftPerUnit: 435.6,
    regionLabel: "Kerala, Tamil Nadu & Coastal Karnataka",
    regionNote: "Verified South Indian land unit (1/100th of an Acre = 435.6 sq.ft).",
    basisDescription: "1 Cent = 435.6 sq.ft = 1/100 Acre",
    isRegional: true,
  },
  {
    code: "MARLA_PUNJAB_HARYANA",
    label: "Marla (Punjab / Haryana — 272.25 sq.ft)",
    shortLabel: "Marla (PB/HR)",
    sqftPerUnit: 272.25,
    regionLabel: "Punjab, Haryana & Himachal Standard Revenue",
    regionNote: "Standard revenue Marla under British/Punjab settlement (1/160 Acre = 272.25 sq.ft). Note: some urban HUDA/local layouts use 225 sq.ft — verify deed.",
    basisDescription: "1 Standard Marla = 272.25 sq.ft = 30.25 sq.yd = 1/20 Kanal",
    isRegional: true,
  },
  {
    code: "KANAL_PUNJAB_HARYANA",
    label: "Kanal (Punjab / Haryana — 5,445 sq.ft)",
    shortLabel: "Kanal (PB/HR)",
    sqftPerUnit: 5445,
    regionLabel: "Punjab, Haryana & Jammu-Kashmir",
    regionNote: "Standard North Indian revenue Kanal (1/8 Acre = 20 Marla = 5,445 sq.ft).",
    basisDescription: "1 Kanal = 5,445 sq.ft = 605 sq.yd = 1/8 Acre",
    isRegional: true,
  },
  {
    code: "KATHA_WEST_BENGAL",
    label: "Katha (West Bengal — 720 sq.ft)",
    shortLabel: "Katha (WB)",
    sqftPerUnit: 720,
    regionLabel: "West Bengal",
    regionNote: "West Bengal revenue standard (1/20 of Bengal Bigha = 720 sq.ft). Katha differs sharply in Bihar and Assam — always select your state.",
    basisDescription: "1 West Bengal Katha = 720 sq.ft = 80 sq.yd",
    isRegional: true,
  },
  {
    code: "KATHA_BIHAR_PATNA",
    label: "Katha (Bihar / Patna — 1,361 sq.ft)",
    shortLabel: "Katha (Bihar)",
    sqftPerUnit: 1361,
    regionLabel: "Bihar (Patna standard)",
    regionNote: "Common Patna/Bihar Katha measurement (~1,361 sq.ft); rural Bihar districts vary by local Laggi length — confirm with revenue records.",
    basisDescription: "1 Bihar (Patna) Katha = 1,361 sq.ft",
    isRegional: true,
  },
  {
    code: "BISWA_UP_PUCCA",
    label: "Pucca Biswa (Western UP / NCR — 1,361.25 sq.ft)",
    shortLabel: "Biswa (UP)",
    sqftPerUnit: 1361.25,
    regionLabel: "Western Uttar Pradesh & NCR",
    regionNote: "1/20th of a Western UP Pucca Bigha (27,225 / 20 = 1,361.25 sq.ft). Kucha Biswa differs — confirm local Tehsil Khatauni.",
    basisDescription: "1 Western UP Pucca Biswa = 1,361.25 sq.ft = 151.25 sq.yd",
    isRegional: true,
  },
  {
    code: "BIGHA_UP_NCR_PUCCA",
    label: "Pucca Bigha (Western UP / NCR — 27,225 sq.ft)",
    shortLabel: "Pucca Bigha (UP)",
    sqftPerUnit: 27225,
    regionLabel: "Western Uttar Pradesh & NCR",
    regionNote: "Western UP & NCR Pucca Bigha (165 ft × 165 ft = 27,225 sq.ft). Bigha is not uniform across India; confirm Tehsil records.",
    basisDescription: "1 Western UP Pucca Bigha = 27,225 sq.ft = 3,025 sq.yd",
    isRegional: true,
  },
  {
    code: "BIGHA_RAJASTHAN_PUCCA",
    label: "Pucca Bigha (Rajasthan — 27,225 sq.ft)",
    shortLabel: "Pucca Bigha (RJ)",
    sqftPerUnit: 27225,
    regionLabel: "Rajasthan (Jaipur / Pucca Standard)",
    regionNote: "Rajasthan Pucca Bigha (165 ft × 165 ft = 27,225 sq.ft). Kucha Bigha in parts of Rajasthan is smaller — verify Jamabandi.",
    basisDescription: "1 Rajasthan Pucca Bigha = 27,225 sq.ft = 3,025 sq.yd",
    isRegional: true,
  },
  {
    code: "BIGHA_WEST_BENGAL",
    label: "Bigha (West Bengal / Assam — 14,400 sq.ft)",
    shortLabel: "Bigha (WB)",
    sqftPerUnit: 14400,
    regionLabel: "West Bengal & Assam",
    regionNote: "Standardized Bengal Bigha (20 Bengal Katha = 14,400 sq.ft).",
    basisDescription: "1 West Bengal Bigha = 14,400 sq.ft = 1,600 sq.yd",
    isRegional: true,
  },
  {
    code: "BIGHA_HIMACHAL_UTTARAKHAND",
    label: "Bigha (Himachal / Uttarakhand — 8,712 sq.ft)",
    shortLabel: "Bigha (HP/UK)",
    sqftPerUnit: 8712,
    regionLabel: "Himachal Pradesh & Uttarakhand",
    regionNote: "Hill-state revenue Bigha (1/5 Acre = 8,712 sq.ft).",
    basisDescription: "1 HP/Uttarakhand Bigha = 8,712 sq.ft = 968 sq.yd",
    isRegional: true,
  },
] as const;

const EXTENDED_UNIT_MAP = new Map<ExtendedAreaUnitCode, ExtendedAreaUnitMetadata>(
  EXTENDED_AREA_UNITS_CATALOG.map((u) => [u.code, u])
);

export interface DetailedAreaConversionResult {
  inputAmount: number;
  fromUnit: ExtendedAreaUnitMetadata;
  toUnit: ExtendedAreaUnitMetadata;
  convertedExact: number;
  convertedValue: number;
  equivalentSqft: number;
  equivalentSqm: number;
  equivalentSqyd: number;
  equivalentAcres: number;
  equivalentHectares: number;
  conversionFormulaText: string;
  involvesRegionalUnit: boolean;
}

export function convertExtendedPropertyArea(input: {
  amount: number;
  fromUnit: ExtendedAreaUnitCode;
  toUnit: ExtendedAreaUnitCode;
}): DetailedAreaConversionResult {
  const val = Number(input.amount);
  if (!Number.isFinite(val) || val < 0) {
    throw new Error("Area value must be a non-negative finite number.");
  }

  const fromMeta = EXTENDED_UNIT_MAP.get(input.fromUnit);
  const toMeta = EXTENDED_UNIT_MAP.get(input.toUnit);
  if (!fromMeta || !toMeta) {
    throw new Error("Unsupported or unverified property area unit.");
  }

  const totalSqft = val * fromMeta.sqftPerUnit;
  const convertedExact = totalSqft / toMeta.sqftPerUnit;
  const totalSqm = totalSqft * EXACT_SQM_PER_SQFT;
  const totalSqyd = totalSqft / EXACT_SQFT_PER_SQYD;
  const totalAcres = totalSqft / EXACT_SQFT_PER_ACRE;
  const totalHectares = totalSqm / 10000;
  const factor = fromMeta.sqftPerUnit / toMeta.sqftPerUnit;

  return {
    inputAmount: val,
    fromUnit: fromMeta,
    toUnit: toMeta,
    convertedExact,
    convertedValue: Number(convertedExact.toFixed(4)),
    equivalentSqft: Number(totalSqft.toFixed(2)),
    equivalentSqm: Number(totalSqm.toFixed(4)),
    equivalentSqyd: Number(totalSqyd.toFixed(2)),
    equivalentAcres: Number(totalAcres.toFixed(6)),
    equivalentHectares: Number(totalHectares.toFixed(6)),
    conversionFormulaText: `1 ${fromMeta.shortLabel} = ${Number(factor.toFixed(6))} ${toMeta.shortLabel}`,
    involvesRegionalUnit: fromMeta.isRegional || toMeta.isRegional,
  };
}

// ---------------------------------------------------------------------------
// PHASE 23 — PRICE PER AREA CALCULATOR (STRICT AREA-TYPE SEMANTICS)
// ---------------------------------------------------------------------------

export type PropertyAreaSemanticType =
  | "CARPET"
  | "BUILT_UP"
  | "SUPER_BUILT_UP"
  | "PLOT";

export const AREA_SEMANTIC_METADATA: Record<
  PropertyAreaSemanticType,
  { label: string; shortLabel: string; explanation: string }
> = {
  CARPET: {
    label: "RERA Carpet Area",
    shortLabel: "Carpet Area",
    explanation:
      "Net usable floor area inside the apartment excluding external walls, common areas, and balconies (RERA standard).",
  },
  BUILT_UP: {
    label: "Built-up Area",
    shortLabel: "Built-up Area",
    explanation:
      "Carpet area plus internal/external wall thickness and exclusive balconies/terraces.",
  },
  SUPER_BUILT_UP: {
    label: "Super Built-up Area (Saleable)",
    shortLabel: "Super Built-up Area",
    explanation:
      "Built-up area plus proportionate loading for lobbies, staircases, lifts, and shared amenities.",
  },
  PLOT: {
    label: "Plot / Land Area",
    shortLabel: "Plot Area",
    explanation:
      "Total surveyed ground boundary area of an independent plot or villa parcel.",
  },
};

export interface PricePerAreaInput {
  propertyPriceInr: number;
  areaValue: number;
  areaUnit: ExtendedAreaUnitCode;
  areaType: PropertyAreaSemanticType;
}

export interface PricePerAreaResult {
  propertyPriceInr: number;
  areaType: PropertyAreaSemanticType;
  areaTypeLabel: string;
  inputAreaValue: number;
  inputUnitLabel: string;
  areaSqft: number;
  areaSqm: number;
  areaSqyd: number;
  pricePerSqftInr: number;
  pricePerSqmInr: number;
  pricePerSqydInr: number;
  comparabilityWarning: string;
}

export function calculatePricePerArea(input: PricePerAreaInput): PricePerAreaResult {
  const price = Number(input.propertyPriceInr);
  const area = Number(input.areaValue);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property price must be greater than zero.");
  }
  if (!Number.isFinite(area) || area <= 0) {
    throw new Error("Property area must be greater than zero.");
  }

  const converted = convertExtendedPropertyArea({
    amount: area,
    fromUnit: input.areaUnit,
    toUnit: "SQFT",
  });
  const sqft = converted.convertedExact;
  const sqm = sqft * EXACT_SQM_PER_SQFT;
  const sqyd = sqft / EXACT_SQFT_PER_SQYD;

  if (sqft <= 0 || sqm <= 0) {
    throw new Error("Area must convert to a positive square footage.");
  }

  const semantic = AREA_SEMANTIC_METADATA[input.areaType];

  return {
    propertyPriceInr: Math.round(price),
    areaType: input.areaType,
    areaTypeLabel: semantic.label,
    inputAreaValue: area,
    inputUnitLabel: converted.fromUnit.shortLabel,
    areaSqft: Number(sqft.toFixed(2)),
    areaSqm: Number(sqm.toFixed(2)),
    areaSqyd: Number(sqyd.toFixed(2)),
    pricePerSqftInr: Math.round(price / sqft),
    pricePerSqmInr: Math.round(price / sqm),
    pricePerSqydInr: Math.round(price / sqyd),
    comparabilityWarning: `Rates shown are calculated on ${semantic.label}. Never compare a Carpet Area rate directly against a Super Built-up Area rate without normalizing for loading factor.`,
  };
}

// ---------------------------------------------------------------------------
// PHASES 24–25 — TRANSPARENT GROSS & UNLEVERED NET RENTAL YIELD ENGINE
// ---------------------------------------------------------------------------

export interface DetailedRentalYieldInput {
  propertyPurchasePriceInr: number;
  monthlyRentInr: number;
  annualMaintenanceInr: number;
  annualOtherExpensesInr: number; // Property tax, insurance, repairs, management
  vacancyMonthsPerYear: number;
  acquisitionCostsInr?: number;
  includeAcquisitionCostsInDenominator?: boolean;
}

export interface DetailedRentalYieldResult {
  propertyPurchasePriceInr: number;
  acquisitionCostsInr: number;
  investmentDenominatorInr: number;
  denominatorBasisLabel: string;
  grossAnnualRentInr: number;
  vacancyLossInr: number;
  effectiveAnnualRentInr: number;
  annualMaintenanceInr: number;
  annualOtherExpensesInr: number;
  totalAnnualOperatingExpensesInr: number;
  netOperatingIncomeInr: number;
  grossYieldPct: number;
  netYieldPct: number;
  isNegativeCashflow: boolean;
  illustrativePaybackYears: number | null;
  assumptions: {
    occupancyPct: number;
    financingTreatment: string;
    taxTreatment: string;
    disclaimer: string;
  };
}

export function calculateDetailedRentalYield(
  input: DetailedRentalYieldInput
): DetailedRentalYieldResult {
  const price = Number(input.propertyPurchasePriceInr);
  const monthlyRent = Number(input.monthlyRentInr);
  const maintenance = Math.max(0, Number(input.annualMaintenanceInr || 0));
  const otherExpenses = Math.max(0, Number(input.annualOtherExpensesInr || 0));
  const vacancyMonths = Number(input.vacancyMonthsPerYear || 0);
  const acquisitionCosts = Math.max(0, Number(input.acquisitionCostsInr || 0));
  const includeAcq = Boolean(input.includeAcquisitionCostsInDenominator && acquisitionCosts > 0);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property purchase price must be greater than zero.");
  }
  if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
    throw new Error("Monthly rental income cannot be negative.");
  }
  if (!Number.isFinite(vacancyMonths) || vacancyMonths < 0 || vacancyMonths >= 12) {
    throw new Error("Vacancy assumption must be between 0 and 11.5 months per year.");
  }

  const grossAnnualRent = monthlyRent * 12;
  const occupiedMonths = 12 - vacancyMonths;
  const effectiveAnnualRent = monthlyRent * occupiedMonths;
  const vacancyLoss = grossAnnualRent - effectiveAnnualRent;
  const totalExpenses = maintenance + otherExpenses;
  const noi = effectiveAnnualRent - totalExpenses;
  const denominator = includeAcq ? price + acquisitionCosts : price;

  const grossYieldPct = Math.round(((grossAnnualRent / price) * 100) * 100) / 100;
  const netYieldPct = Math.round(((noi / denominator) * 100) * 100) / 100;
  const occupancyPct = Math.round(((occupiedMonths / 12) * 100) * 10) / 10;

  return {
    propertyPurchasePriceInr: Math.round(price),
    acquisitionCostsInr: Math.round(acquisitionCosts),
    investmentDenominatorInr: Math.round(denominator),
    denominatorBasisLabel: includeAcq
      ? "Property Purchase Price + Acquisition Costs"
      : "Property Purchase Price Only",
    grossAnnualRentInr: Math.round(grossAnnualRent),
    vacancyLossInr: Math.round(vacancyLoss),
    effectiveAnnualRentInr: Math.round(effectiveAnnualRent),
    annualMaintenanceInr: Math.round(maintenance),
    annualOtherExpensesInr: Math.round(otherExpenses),
    totalAnnualOperatingExpensesInr: Math.round(totalExpenses),
    netOperatingIncomeInr: Math.round(noi),
    grossYieldPct,
    netYieldPct,
    isNegativeCashflow: noi < 0,
    illustrativePaybackYears: noi > 0 ? Math.round((denominator / noi) * 10) / 10 : null,
    assumptions: {
      occupancyPct,
      financingTreatment:
        "Unlevered property yield — home loan EMI / mortgage principal repayment is NOT deducted as an operating expense.",
      taxTreatment:
        "Pre-income-tax estimate. Personal income tax (Section 24 standard deduction, slab rates) and capital gains are not modeled.",
      disclaimer:
        "Illustrative projection strictly based on your entered rent, vacancy, and expense assumptions. Rental income, occupancy, and future capital appreciation are never guaranteed.",
    },
  };
}

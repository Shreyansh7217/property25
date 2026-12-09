import { z } from "zod";

/**
 * property25 — Strict BE-11 Market Intelligence, Valuation,
 * Investment Analysis & Authorized Import Validation Schemas.
 */

export const SUPPORTED_VALUATION_CATEGORIES = [
  "RESIDENTIAL",
  "COMMERCIAL",
  "PLOT_LAND",
] as const;

export const SUPPORTED_VALUATION_PROPERTY_TYPES = [
  "APARTMENT",
  "VILLA",
  "INDEPENDENT_HOUSE",
  "BUILDER_FLOOR",
  "PENTHOUSE",
  "STUDIO",
  "RESIDENTIAL_PLOT",
  "COMMERCIAL_OFFICE",
  "RETAIL_SHOP",
  "WAREHOUSE",
] as const;

export const AREA_BASIS_ENUM = z.enum([
  "CARPET",
  "BUILT_UP",
  "SUPER_BUILT_UP",
  "PLOT",
]);

export const AREA_UNIT_ENUM = z.enum([
  "SQFT",
  "SQM",
  "SQYD",
  "ACRE",
  "HECTARE",
  "GUNTHA",
  "GROUND",
  "CENT",
]);

export const LISTING_PURPOSE_ENUM = z.enum(["SALE", "RENT", "LEASE", "PG"]);

export const DATA_CATEGORY_ENUM = z.enum([
  "LISTING_ASKING_PRICE",
  "RENTAL_ASKING_PRICE",
  "VERIFIED_TRANSACTION_PRICE",
  "APPROVED_VALUATION_DATA",
  "MODELED_ESTIMATE",
]);

export const PROVENANCE_SOURCE_TYPE_ENUM = z.enum([
  "FIRST_PARTY_LISTING",
  "AUTHORIZED_PARTNER_FEED",
  "LICENSED_COMMERCIAL_DATA",
  "OFFICIAL_PUBLIC_RECORD",
  "APPROVED_APPRAISAL",
]);

const slugPattern = /^[a-z0-9][a-z0-9-]{0,119}$/;

export const valuationEstimateRequestSchema = z
  .object({
    citySlug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(slugPattern, "Provide a valid lowercase city slug."),
    localitySlug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(slugPattern, "Provide a valid lowercase locality slug."),
    propertyCategory: z.string().trim().min(2).max(40),
    propertyType: z.string().trim().min(2).max(50),
    listingPurpose: z.enum(["SALE", "RENT", "LEASE"]).default("SALE"),
    areaValue: z.number().finite().positive("Property area must be positive.").max(10_000_000),
    areaUnit: AREA_UNIT_ENUM.default("SQFT"),
    areaBasis: AREA_BASIS_ENUM,
    bedrooms: z.number().int().min(0).max(20).optional().nullable(),
    propertyAgeYears: z.number().int().min(0).max(120).optional().nullable(),
    latitude: z.number().finite().min(6).max(38).optional().nullable(),
    longitude: z.number().finite().min(68).max(98).optional().nullable(),
    valuationDateIso: z.string().datetime().optional(),
    maxComparables: z.number().int().min(5).max(30).default(15),
  })
  .strict();

export type ValuationEstimateRequestInput = z.infer<
  typeof valuationEstimateRequestSchema
>;

export const localityTrendsQuerySchema = z
  .object({
    citySlug: z.string().trim().toLowerCase().regex(slugPattern),
    localitySlug: z.string().trim().toLowerCase().regex(slugPattern),
    propertyCategory: z.string().trim().min(2).max(40).default("RESIDENTIAL"),
    listingPurpose: LISTING_PURPOSE_ENUM.default("SALE"),
    areaBasis: AREA_BASIS_ENUM.default("CARPET"),
    dataCategory: DATA_CATEGORY_ENUM.default("LISTING_ASKING_PRICE"),
    fromMonth: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM format.")
      .optional(),
    toMonth: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM format.")
      .optional(),
    maxMonths: z.coerce.number().int().min(1).max(60).default(12),
  })
  .strict();

export type LocalityTrendsQueryInput = z.infer<typeof localityTrendsQuerySchema>;

export const investmentAnalysisRequestSchema = z
  .object({
    propertyPurchasePriceInr: z
      .number()
      .finite()
      .positive("Purchase price must be greater than zero.")
      .max(100_000_000_000),
    rentAmountInr: z
      .number()
      .finite()
      .min(0, "Rent cannot be negative.")
      .max(100_000_000),
    rentPeriod: z.enum(["MONTHLY", "ANNUAL"]).default("MONTHLY"),
    rentAssumptionSource: z
      .enum(["ACTUAL_LEASE_ENTERED", "USER_ASSUMED_RENT"])
      .default("USER_ASSUMED_RENT"),
    upfrontAcquisitionCostsInr: z.number().finite().min(0).max(50_000_000_000).default(0),
    includeAcquisitionCostsInYieldDenominator: z.boolean().default(false),
    annualMaintenanceInr: z.number().finite().min(0).max(50_000_000).default(0),
    annualPropertyTaxInr: z.number().finite().min(0).max(50_000_000).default(0),
    annualInsuranceAndOtherInr: z.number().finite().min(0).max(50_000_000).default(0),
    vacancyMonthsPerYear: z.number().finite().min(0).max(11.5).default(0),
    financing: z
      .object({
        enabled: z.boolean().default(false),
        downPaymentInr: z.number().finite().min(0).default(0),
        annualInterestRatePct: z.number().finite().min(0).max(30).default(8.5),
        tenureYears: z.number().int().min(1).max(35).default(20),
      })
      .strict()
      .optional(),
    hypotheticalAppreciation: z
      .object({
        enabled: z.boolean().default(false),
        holdingYears: z.number().int().min(1).max(30).default(5),
        conservativeAnnualRatePct: z.number().finite().min(-10).max(20).optional(),
        baseAnnualRatePct: z.number().finite().min(-10).max(25).optional(),
        optimisticAnnualRatePct: z.number().finite().min(-10).max(30).optional(),
        acknowledgeHypotheticalOnly: z.boolean().default(false),
      })
      .strict()
      .optional(),
  })
  .strict();

export type InvestmentAnalysisRequestInput = z.infer<
  typeof investmentAnalysisRequestSchema
>;

export const snapshotTriggerSchema = z
  .object({
    dryRun: z.boolean().default(true),
    batchSize: z.number().int().min(1).max(200).default(50),
    runLocalityAggregation: z.boolean().default(true),
    periodKey: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "periodKey must use YYYY-MM format.")
      .optional(),
  })
  .strict();

export type SnapshotTriggerInput = z.infer<typeof snapshotTriggerSchema>;

const marketDataImportRowSchema = z
  .object({
    propertyId: z.string().trim().min(2).max(120),
    observationTimestamp: z.string().datetime({
      message: "Every imported market observation must include an explicit ISO-8601 observationTimestamp.",
    }),
    dataCategory: z.enum([
      "LISTING_ASKING_PRICE",
      "RENTAL_ASKING_PRICE",
      "VERIFIED_TRANSACTION_PRICE",
      "APPROVED_VALUATION_DATA",
    ]),
    priceAmountInr: z.number().finite().positive().max(100_000_000_000),
    priceUnit: z.enum(["TOTAL_SALE_INR", "MONTHLY_RENT_INR", "ANNUAL_RENT_INR"]),
    listingPurpose: LISTING_PURPOSE_ENUM,
    propertyCategory: z.string().trim().min(2).max(40),
    propertyType: z.string().trim().min(2).max(50),
    areaValue: z.number().finite().positive().max(10_000_000),
    areaUnit: AREA_UNIT_ENUM.default("SQFT"),
    areaBasis: AREA_BASIS_ENUM,
    bedrooms: z.number().int().min(0).max(20).optional().nullable(),
    cityName: z.string().trim().min(2).max(100),
    citySlug: z.string().trim().toLowerCase().regex(slugPattern),
    localityName: z.string().trim().min(2).max(120),
    localitySlug: z.string().trim().toLowerCase().regex(slugPattern),
    latitude: z.number().finite().min(6).max(38).optional().nullable(),
    longitude: z.number().finite().min(68).max(98).optional().nullable(),
    originalRecordRef: z.string().trim().min(2).max(160),
  })
  .strict();

export const marketDataImportRequestSchema = z
  .object({
    mode: z.enum(["DRY_RUN", "APPLY"]).default("DRY_RUN"),
    explicitApplyAuthorization: z.boolean().default(false),
    sourceType: PROVENANCE_SOURCE_TYPE_ENUM,
    sourceName: z.string().trim().min(3).max(140),
    sourceReference: z.string().trim().min(3).max(300),
    licenseUsageRights: z
      .string()
      .trim()
      .min(10, "Document explicit license or authorized usage rights before importing."),
    attributionText: z.string().trim().min(3).max(200),
    verificationStatus: z
      .enum(["OBSERVED_LISTING", "UNVERIFIED_IMPORT", "VERIFIED_RECORD"])
      .default("UNVERIFIED_IMPORT"),
    records: z.array(marketDataImportRowSchema).min(1).max(250),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.mode === "APPLY" && !val.explicitApplyAuthorization) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["explicitApplyAuthorization"],
        message:
          "APPLY mode requires explicitApplyAuthorization=true after reviewing a DRY_RUN preview.",
      });
    }
    const lowerRights = val.licenseUsageRights.toLowerCase();
    if (
      lowerRights.includes("scraped") ||
      lowerRights.includes("unlicensed") ||
      lowerRights.includes("unauthorized")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["licenseUsageRights"],
        message:
          "Scraped, unlicensed, or unauthorized third-party datasets are strictly prohibited.",
      });
    }
  });

export type MarketDataImportRequestInput = z.infer<
  typeof marketDataImportRequestSchema
>;

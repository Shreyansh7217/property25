import { z } from "zod";
import {
  EMPLOYMENT_TYPES,
  LENDER_INTEGRATION_CAPABILITIES,
  LENDER_PARTNERSHIP_STATUSES,
  LENDER_TYPES,
  LOAN_APPLICATION_STATUSES,
  LOAN_INTEREST_TYPES,
  LOAN_PRODUCT_CATEGORIES,
  LOAN_PRODUCT_PUBLICATION_STATUSES,
} from "@/models/HomeLoan";

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const preliminaryEligibilityInputSchema = z
  .object({
    monthlyIncomeInr: z.number().finite().positive().max(100_000_000),
    incomeBasis: z.enum(["TAKE_HOME", "GROSS"]).default("TAKE_HOME"),
    existingMonthlyObligationsInr: z.number().finite().min(0).max(100_000_000).default(0),
    propertyPriceInr: z.number().finite().positive().max(10_000_000_000).nullable().optional(),
    proposedDownPaymentInr: z.number().finite().min(0).max(10_000_000_000).nullable().optional(),
    requestedLoanAmountInr: z.number().finite().positive().max(10_000_000_000).nullable().optional(),
    tenureYears: z.number().int().min(1).max(30).default(20),
    indicativeAnnualRatePct: z.number().finite().min(0).max(30).default(8.75),
    comfortableObligationRatioPct: z.number().finite().min(15).max(60).default(45),
    employmentType: z.enum(EMPLOYMENT_TYPES).default("SALARIED"),
    loanPurpose: z.enum(LOAN_PRODUCT_CATEGORIES).default("HOME_PURCHASE"),
    applicantAgeYears: z.number().int().min(18).max(75).nullable().optional(),
  })
  .strict();

export const createLendingPartnerSchema = z
  .object({
    partnerCode: z
      .string()
      .trim()
      .min(3)
      .max(48)
      .regex(/^[A-Z0-9_-]+$/, "Partner code must use uppercase letters, digits, underscores, or hyphens."),
    legalName: z.string().trim().min(3).max(180),
    publicName: z.string().trim().min(2).max(120),
    lenderType: z.enum(LENDER_TYPES),
    officialWebsiteUrl: z
      .string()
      .trim()
      .refine(isSafeHttpsUrl, "Official website must be a valid HTTPS URL."),
    approvedLogoAssetUrl: z
      .string()
      .trim()
      .refine(isSafeHttpsUrl, "Approved logo asset URL must be HTTPS.")
      .nullable()
      .optional(),
    logoRightsVerified: z.boolean().default(false),
    regulatoryIdentity: z.string().trim().max(140).nullable().optional(),
    partnershipStatus: z
      .enum(LENDER_PARTNERSHIP_STATUSES)
      .default("INFORMATIONAL_LISTING"),
    approvedIntegrationCapabilities: z
      .array(z.enum(LENDER_INTEGRATION_CAPABILITIES))
      .min(1)
      .default(["CATALOG_ONLY"]),
    supportedCities: z.array(z.string().trim().min(2).max(80)).max(100).default([]),
    supportedPropertyCategories: z
      .array(z.string().trim().min(2).max(64))
      .max(20)
      .default([]),
    publicContactChannel: z.string().trim().max(180).nullable().optional(),
    commercialDisclosureText: z.string().trim().min(10).max(600).optional(),
    sourceUrl: z
      .string()
      .trim()
      .refine(isSafeHttpsUrl, "Source URL must be a valid HTTPS URL."),
    adapterKey: z.enum(["NONE", "TEST_MOCK_ADAPTER"]).default("NONE"),
    webhookSecretEnvKey: z
      .string()
      .trim()
      .regex(/^[A-Z0-9_]{6,64}$/)
      .nullable()
      .optional(),
    isTestFixture: z.boolean().default(false),
  })
  .strict()
  .refine(
    (v) => !v.approvedLogoAssetUrl || v.logoRightsVerified,
    "Approved logo URL requires explicit logoRightsVerified=true confirmation."
  );

export const updateLendingPartnerSchema = z
  .object({
    partnershipStatus: z.enum(LENDER_PARTNERSHIP_STATUSES).optional(),
    approvedIntegrationCapabilities: z
      .array(z.enum(LENDER_INTEGRATION_CAPABILITIES))
      .min(1)
      .optional(),
    supportedCities: z.array(z.string().trim().min(2).max(80)).max(100).optional(),
    commercialDisclosureText: z.string().trim().min(10).max(600).optional(),
    adapterKey: z.enum(["NONE", "TEST_MOCK_ADAPTER"]).optional(),
    reason: z.string().trim().min(5).max(400),
  })
  .strict();

export const createLoanProductSchema = z
  .object({
    productCode: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .regex(/^[A-Z0-9_-]+$/),
    partnerId: z.string().trim().min(4).max(80),
    productName: z.string().trim().min(3).max(160),
    productCategory: z.enum(LOAN_PRODUCT_CATEGORIES),
    interestType: z.enum(LOAN_INTEREST_TYPES),
    advertisedRateMinPct: z.number().finite().min(0).max(30).nullable().optional(),
    advertisedRateMaxPct: z.number().finite().min(0).max(30).nullable().optional(),
    benchmarkName: z.string().trim().max(80).nullable().optional(),
    minTenureYears: z.number().int().min(1).max(30).default(1),
    maxTenureYears: z.number().int().min(1).max(40).default(30),
    minLoanAmountInr: z.number().int().min(50_000).max(10_000_000_000).nullable().optional(),
    maxLoanAmountInr: z.number().int().min(50_000).max(10_000_000_000).nullable().optional(),
    processingFeeSummary: z.string().trim().min(3).max(300),
    otherChargesSummary: z.string().trim().max(400).nullable().optional(),
    eligibilitySummary: z.string().trim().min(5).max(600),
    kfsOfficialUrl: z
      .string()
      .trim()
      .refine(isSafeHttpsUrl, "KFS URL must be a valid HTTPS URL.")
      .nullable()
      .optional(),
    officialSourceUrl: z
      .string()
      .trim()
      .refine(isSafeHttpsUrl, "Official source URL must be a valid HTTPS URL."),
    effectiveDate: z.string().datetime().nullable().optional(),
    lastVerifiedAt: z.string().datetime().nullable().optional(),
    staleAfterDays: z.number().int().min(1).max(180).default(30),
    isSponsoredPlacement: z.boolean().default(false),
    sponsoredLabel: z.string().trim().max(40).nullable().optional(),
    changeReason: z.string().trim().min(5).max(300).default("Initial draft loan product creation"),
  })
  .strict()
  .refine(
    (v) =>
      v.advertisedRateMinPct == null ||
      v.advertisedRateMaxPct == null ||
      v.advertisedRateMaxPct >= v.advertisedRateMinPct,
    "advertisedRateMaxPct must be greater than or equal to advertisedRateMinPct."
  )
  .refine(
    (v) => v.maxTenureYears >= v.minTenureYears,
    "maxTenureYears must be greater than or equal to minTenureYears."
  )
  .refine(
    (v) => !v.isSponsoredPlacement || Boolean(v.sponsoredLabel?.trim()),
    "Sponsored lender products must specify an explicit sponsoredLabel."
  );

export const updateLoanProductSchema = z
  .object({
    advertisedRateMinPct: z.number().finite().min(0).max(30).nullable().optional(),
    advertisedRateMaxPct: z.number().finite().min(0).max(30).nullable().optional(),
    processingFeeSummary: z.string().trim().min(3).max(300).optional(),
    officialSourceUrl: z
      .string()
      .trim()
      .refine(isSafeHttpsUrl, "Official source URL must be HTTPS.")
      .optional(),
    effectiveDate: z.string().datetime().nullable().optional(),
    lastVerifiedAt: z.string().datetime().nullable().optional(),
    publicationStatus: z.enum(LOAN_PRODUCT_PUBLICATION_STATUSES).optional(),
    changeReason: z.string().trim().min(5).max(400),
  })
  .strict();

/**
 * Phase 19, 21 & 25 — Strictly Privacy-Minimized Loan Application Intake Schema
 * `.strict()` rejects any prohibited sensitive identifier (Aadhaar, PAN, OTP,
 * bank password, credit score, card number, CVV)!
 */
export const createLoanApplicationSchema = z
  .object({
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(120)
      .regex(/^[A-Za-z0-9:_-]+$/),
    propertyId: z.string().trim().min(4).max(80).nullable().optional(),
    projectId: z.string().trim().min(4).max(80).nullable().optional(),
    requestedLoanAmountInr: z.number().int().min(100_000).max(2_000_000_000),
    proposedDownPaymentInr: z.number().int().min(0).max(2_000_000_000).nullable().optional(),
    preferredTenureYears: z.number().int().min(1).max(30),
    loanPurpose: z.enum(LOAN_PRODUCT_CATEGORIES).default("HOME_PURCHASE"),
    selectedPartnerId: z.string().trim().min(4).max(80).nullable().optional(),
    selectedProductId: z.string().trim().min(4).max(80).nullable().optional(),
    contactInfo: z
      .object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(160),
        phone: z
          .string()
          .trim()
          .regex(/^\+?[0-9\s-]{10,16}$/, "Provide a valid 10–15 digit phone number."),
      })
      .strict(),
    minimalFinancialProfile: z
      .object({
        employmentType: z.enum(EMPLOYMENT_TYPES),
        approxMonthlyIncomeInr: z.number().int().min(10_000).max(100_000_000),
        approxMonthlyObligationsInr: z.number().int().min(0).max(100_000_000).default(0),
        city: z.string().trim().min(2).max(80),
        coApplicantPresent: z.boolean().default(false),
      })
      .strict(),
    consents: z
      .object({
        loanProcessingConsent: z.boolean(),
        partnerSharingConsent: z.boolean().default(false),
        communicationUpdatesConsent: z.boolean().default(false),
        consentVersion: z.string().trim().min(2).max(32).default("2026-11-v1"),
      })
      .strict(),
    sourceContext: z.string().trim().max(80).default("HOME_LOANS_PORTAL"),
  })
  .strict();

export const adminUpdateLoanApplicationSchema = z
  .object({
    status: z.enum(LOAN_APPLICATION_STATUSES).optional(),
    assignedStaffUserId: z.string().trim().min(4).max(80).nullable().optional(),
    closureReason: z.string().trim().max(300).nullable().optional(),
    applicantMessage: z.string().trim().min(5).max(400).optional(),
    internalNotes: z.string().trim().min(5).max(500),
  })
  .strict();

export const referLoanApplicationSchema = z
  .object({
    partnerId: z.string().trim().min(4).max(80),
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(120)
      .regex(/^[A-Za-z0-9:_-]+$/),
    notes: z.string().trim().min(5).max(400),
  })
  .strict();

export const partnerCallbackPayloadSchema = z
  .object({
    eventId: z.string().trim().min(6).max(120),
    applicationRef: z.string().trim().min(6).max(64),
    partnerReferenceId: z.string().trim().min(4).max(120),
    reportedStatus: z.enum([
      "ACKNOWLEDGED",
      "ADDITIONAL_INFO_REQUESTED",
      "CLOSED",
    ]),
    applicantSafeMessage: z.string().trim().min(5).max(300),
    occurredAt: z.string().datetime().optional(),
  })
  .strict();

export const withdrawConsentSchema = z
  .object({
    consentType: z.enum([
      "LOAN_PROCESSING",
      "PARTNER_SHARING",
      "COMMUNICATION_UPDATES",
    ]),
    reason: z.string().trim().min(5).max(400),
  })
  .strict();

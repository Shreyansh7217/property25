import mongoose, { Schema, type Model } from "mongoose";

/**
 * property25 — BE-10 Home Loans & Banking Ecosystem MongoDB Models
 *
 * Strictly separates:
 * 1. LendingPartner (`lending_partners`) — Verified bank/NBFC partner registry with explicit partnership classification
 * 2. BankLoanProduct (`bank_loan_products`) — Source-verified loan product catalog with staleness & immutable version history
 * 3. LoanApplication (`loan_applications`) — Consent-governed, privacy-minimized loan assistance records (NO Aadhaar/PAN/passwords/credit scores!)
 * 4. LoanApplicationEvent (`loan_application_events`) — Immutable applicant + internal audit timeline
 * 5. LoanPartnerReferral (`loan_partner_referrals`) — Idempotent consent-verified referral transmissions & signed callbacks
 */

export const LENDER_TYPES = [
  "PUBLIC_SECTOR_BANK",
  "PRIVATE_SECTOR_BANK",
  "HOUSING_FINANCE_COMPANY",
  "NBFC",
  "COOPERATIVE_BANK",
] as const;
export type LenderType = (typeof LENDER_TYPES)[number];

export const LENDER_PARTNERSHIP_STATUSES = [
  "INFORMATIONAL_LISTING",
  "UNDER_REVIEW",
  "CONTRACTED_PARTNER",
  "INTEGRATION_CONFIGURED",
  "ACTIVE_FOR_AUTHORIZED_REFERRALS",
] as const;
export type LenderPartnershipStatus = (typeof LENDER_PARTNERSHIP_STATUSES)[number];

export const LENDER_INTEGRATION_CAPABILITIES = [
  "CATALOG_ONLY",
  "MANUAL_ASSISTED_REFERRAL",
  "SIGNED_API_REFERRAL",
  "CALLBACK_WEBHOOK",
] as const;
export type LenderIntegrationCapability =
  (typeof LENDER_INTEGRATION_CAPABILITIES)[number];

export const LOAN_PRODUCT_CATEGORIES = [
  "HOME_PURCHASE",
  "HOME_CONSTRUCTION",
  "PLOT_AND_CONSTRUCTION",
  "BALANCE_TRANSFER",
  "HOME_EXTENSION",
  "NRI_HOME_LOAN",
] as const;
export type LoanProductCategory = (typeof LOAN_PRODUCT_CATEGORIES)[number];

export const LOAN_INTEREST_TYPES = ["FLOATING", "FIXED", "HYBRID"] as const;
export type LoanInterestType = (typeof LOAN_INTEREST_TYPES)[number];

export const LOAN_PRODUCT_PUBLICATION_STATUSES = [
  "DRAFT",
  "PENDING_REVIEW",
  "VERIFIED_PUBLISHED",
  "ARCHIVED",
] as const;
export type LoanProductPublicationStatus =
  (typeof LOAN_PRODUCT_PUBLICATION_STATUSES)[number];

export const LOAN_APPLICATION_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "INTERNAL_REVIEW",
  "READY_FOR_PARTNER",
  "REFERRED_TO_PARTNER",
  "PARTNER_ACKNOWLEDGED",
  "ADDITIONAL_INFORMATION_REQUIRED",
  "CLOSED",
] as const;
export type LoanApplicationStatus = (typeof LOAN_APPLICATION_STATUSES)[number];

export const EMPLOYMENT_TYPES = [
  "SALARIED",
  "SELF_EMPLOYED_PROFESSIONAL",
  "SELF_EMPLOYED_BUSINESS",
  "NRI",
  "OTHER",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const LOAN_CONSENT_TYPES = [
  "LOAN_PROCESSING",
  "PARTNER_SHARING",
  "COMMUNICATION_UPDATES",
] as const;
export type LoanConsentType = (typeof LOAN_CONSENT_TYPES)[number];

export const LOAN_REFERRAL_STATUSES = [
  "QUEUED",
  "TRANSMITTED",
  "ACKNOWLEDGED",
  "ADDITIONAL_INFO_REQUESTED",
  "FAILED",
  "CANCELLED",
  "CLOSED",
] as const;
export type LoanReferralStatus = (typeof LOAN_REFERRAL_STATUSES)[number];

export const DOCUMENT_CHECKLIST_CATEGORIES = [
  "IDENTITY",
  "INCOME",
  "EMPLOYMENT_OR_BUSINESS",
  "PROPERTY",
  "BANK_STATEMENTS",
  "LENDER_SPECIFIC",
] as const;
export type DocumentChecklistCategory =
  (typeof DOCUMENT_CHECKLIST_CATEGORIES)[number];

export interface LendingPartnerDoc {
  _id: string;
  id: string;
  partnerCode: string;
  legalName: string;
  publicName: string;
  lenderType: LenderType;
  officialWebsiteUrl: string;
  approvedLogoAssetUrl: string | null;
  logoRightsVerified: boolean;
  regulatoryIdentity: string | null;
  partnershipStatus: LenderPartnershipStatus;
  approvedIntegrationCapabilities: LenderIntegrationCapability[];
  supportedCities: string[];
  supportedPropertyCategories: string[];
  publicContactChannel: string | null;
  commercialDisclosureText: string;
  sourceUrl: string;
  lastVerifiedAt: Date | null;
  adapterKey: "NONE" | "TEST_MOCK_ADAPTER";
  webhookSecretEnvKey: string | null;
  isTestFixture: boolean;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoanProductVersionSnapshot {
  versionNumber: number;
  advertisedRateMinPct: number | null;
  advertisedRateMaxPct: number | null;
  processingFeeSummary: string;
  officialSourceUrl: string;
  effectiveDate: Date | null;
  verifiedAt: Date | null;
  changeReason: string;
  actorId: string | null;
  recordedAt: Date;
}

export interface BankLoanProductDoc {
  _id: string;
  id: string;
  productCode: string;
  partnerId: string;
  partnerCode: string;
  partnerPublicName: string;
  productName: string;
  productCategory: LoanProductCategory;
  interestType: LoanInterestType;
  advertisedRateMinPct: number | null;
  advertisedRateMaxPct: number | null;
  benchmarkName: string | null;
  minTenureYears: number;
  maxTenureYears: number;
  minLoanAmountInr: number | null;
  maxLoanAmountInr: number | null;
  processingFeeSummary: string;
  otherChargesSummary: string | null;
  eligibilitySummary: string;
  kfsOfficialUrl: string | null;
  officialSourceUrl: string;
  effectiveDate: Date | null;
  lastVerifiedAt: Date | null;
  staleAfterDays: number;
  publicationStatus: LoanProductPublicationStatus;
  isSponsoredPlacement: boolean;
  sponsoredLabel: string | null;
  versionNumber: number;
  versionHistory: LoanProductVersionSnapshot[];
  createdById: string | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoanConsentRecord {
  consentType: LoanConsentType;
  version: string;
  granted: boolean;
  purposeText: string;
  intendedRecipientScope: string;
  sourceChannel: string;
  grantedAt: Date | null;
  withdrawnAt: Date | null;
}

export interface LoanDocumentChecklistItem {
  itemCode: string;
  category: DocumentChecklistCategory;
  label: string;
  applicabilityNote: string;
  status:
    | "NOT_REQUESTED"
    | "PENDING_FROM_APPLICANT"
    | "VERIFIED_BY_PARTNER"
    | "NOT_APPLICABLE";
  uploadAllowed: boolean;
}

export interface LoanApplicationDoc {
  _id: string;
  id: string;
  applicationRef: string;
  idempotencyKey: string;
  applicantUserId: string | null;
  isGuestApplication: boolean;
  guestAccessTokenHash: string | null;
  propertyId: string | null;
  projectId: string | null;
  propertySnapshot: {
    title: string;
    city: string | null;
    askingPriceInr: number | null;
    category: string | null;
  } | null;
  requestedLoanAmountInr: number;
  proposedDownPaymentInr: number | null;
  preferredTenureYears: number;
  loanPurpose: LoanProductCategory;
  selectedPartnerId: string | null;
  selectedProductId: string | null;
  contactInfo: {
    fullName: string;
    email: string;
    phone: string;
  };
  minimalFinancialProfile: {
    employmentType: EmploymentType;
    approxMonthlyIncomeInr: number;
    approxMonthlyObligationsInr: number;
    city: string;
    coApplicantPresent: boolean;
  };
  consents: LoanConsentRecord[];
  status: LoanApplicationStatus;
  closureReason: string | null;
  assignedStaffUserId: string | null;
  assignedPartnerId: string | null;
  assignedPartnerCode: string | null;
  documentChecklist: LoanDocumentChecklistItem[];
  sourceContext: string;
  lastPartnerUpdateAt: Date | null;
  submittedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoanApplicationEventDoc {
  _id: string;
  id: string;
  applicationId: string;
  eventType:
    | "CREATED"
    | "SUBMITTED"
    | "CONSENT_RECORDED"
    | "CONSENT_WITHDRAWN"
    | "STATUS_CHANGED"
    | "STAFF_ASSIGNED"
    | "PARTNER_ASSIGNED"
    | "REFERRAL_SENT"
    | "PARTNER_CALLBACK_RECEIVED"
    | "DOCUMENT_CHECKLIST_UPDATED"
    | "CLOSED";
  actorType: "APPLICANT" | "SUPER_ADMIN" | "PARTNER_CALLBACK" | "SYSTEM";
  actorId: string | null;
  previousStatus: LoanApplicationStatus | null;
  newStatus: LoanApplicationStatus | null;
  visibleToApplicant: boolean;
  applicantMessage: string;
  internalNotes: string | null;
  providerEventId: string | null;
  createdAt: Date;
}

export interface LoanPartnerReferralDoc {
  _id: string;
  id: string;
  idempotencyKey: string;
  applicationId: string;
  applicationRef: string;
  partnerId: string;
  partnerCode: string;
  adapterType: "MANUAL_REVIEW_QUEUE" | "TEST_MOCK_ADAPTER";
  consentRecordSnapshot: LoanConsentRecord;
  transmittedFieldNames: string[];
  partnerReferenceId: string | null;
  referralStatus: LoanReferralStatus;
  partnerReportedStatus: string | null;
  lastResponseSummary: string | null;
  attemptCount: number;
  sentByAdminId: string | null;
  sentAt: Date | null;
  acknowledgedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const lendingPartnerSchema = new Schema<LendingPartnerDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    partnerCode: { type: String, required: true, unique: true },
    legalName: { type: String, required: true },
    publicName: { type: String, required: true },
    lenderType: { type: String, enum: [...LENDER_TYPES], required: true },
    officialWebsiteUrl: { type: String, required: true },
    approvedLogoAssetUrl: { type: String, default: null },
    logoRightsVerified: { type: Boolean, default: false },
    regulatoryIdentity: { type: String, default: null },
    partnershipStatus: {
      type: String,
      enum: [...LENDER_PARTNERSHIP_STATUSES],
      default: "INFORMATIONAL_LISTING",
      index: true,
    },
    approvedIntegrationCapabilities: {
      type: [String],
      enum: [...LENDER_INTEGRATION_CAPABILITIES],
      default: ["CATALOG_ONLY"],
    },
    supportedCities: { type: [String], default: [] },
    supportedPropertyCategories: { type: [String], default: [] },
    publicContactChannel: { type: String, default: null },
    commercialDisclosureText: {
      type: String,
      default:
        "Informational lender listing. property25 is not a bank or licensed lender.",
    },
    sourceUrl: { type: String, required: true },
    lastVerifiedAt: { type: Date, default: null },
    adapterKey: {
      type: String,
      enum: ["NONE", "TEST_MOCK_ADAPTER"],
      default: "NONE",
    },
    webhookSecretEnvKey: { type: String, default: null },
    isTestFixture: { type: Boolean, default: false },
    createdById: { type: String, default: null },
    updatedById: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "lending_partners", versionKey: false, id: false }
);

const bankLoanProductSchema = new Schema<BankLoanProductDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    productCode: { type: String, required: true, unique: true },
    partnerId: { type: String, required: true, index: true },
    partnerCode: { type: String, required: true, index: true },
    partnerPublicName: { type: String, required: true },
    productName: { type: String, required: true },
    productCategory: {
      type: String,
      enum: [...LOAN_PRODUCT_CATEGORIES],
      required: true,
      index: true,
    },
    interestType: {
      type: String,
      enum: [...LOAN_INTEREST_TYPES],
      required: true,
    },
    advertisedRateMinPct: { type: Number, default: null },
    advertisedRateMaxPct: { type: Number, default: null },
    benchmarkName: { type: String, default: null },
    minTenureYears: { type: Number, default: 1 },
    maxTenureYears: { type: Number, default: 30 },
    minLoanAmountInr: { type: Number, default: null },
    maxLoanAmountInr: { type: Number, default: null },
    processingFeeSummary: { type: String, required: true },
    otherChargesSummary: { type: String, default: null },
    eligibilitySummary: { type: String, required: true },
    kfsOfficialUrl: { type: String, default: null },
    officialSourceUrl: { type: String, required: true },
    effectiveDate: { type: Date, default: null },
    lastVerifiedAt: { type: Date, default: null },
    staleAfterDays: { type: Number, default: 30 },
    publicationStatus: {
      type: String,
      enum: [...LOAN_PRODUCT_PUBLICATION_STATUSES],
      default: "DRAFT",
      index: true,
    },
    isSponsoredPlacement: { type: Boolean, default: false },
    sponsoredLabel: { type: String, default: null },
    versionNumber: { type: Number, default: 1 },
    versionHistory: { type: Schema.Types.Mixed, default: () => [] },
    createdById: { type: String, default: null },
    reviewedById: { type: String, default: null },
    reviewedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "bank_loan_products", versionKey: false, id: false }
);

bankLoanProductSchema.index({
  publicationStatus: 1,
  productCategory: 1,
  advertisedRateMinPct: 1,
});

const loanApplicationSchema = new Schema<LoanApplicationDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    applicationRef: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, required: true, unique: true },
    applicantUserId: { type: String, default: null, index: true },
    isGuestApplication: { type: Boolean, default: false },
    guestAccessTokenHash: { type: String, default: null },
    propertyId: { type: String, default: null, index: true },
    projectId: { type: String, default: null },
    propertySnapshot: { type: Schema.Types.Mixed, default: null },
    requestedLoanAmountInr: { type: Number, required: true },
    proposedDownPaymentInr: { type: Number, default: null },
    preferredTenureYears: { type: Number, required: true },
    loanPurpose: {
      type: String,
      enum: [...LOAN_PRODUCT_CATEGORIES],
      default: "HOME_PURCHASE",
    },
    selectedPartnerId: { type: String, default: null },
    selectedProductId: { type: String, default: null },
    contactInfo: { type: Schema.Types.Mixed, required: true },
    minimalFinancialProfile: { type: Schema.Types.Mixed, required: true },
    consents: { type: Schema.Types.Mixed, default: () => [] },
    status: {
      type: String,
      enum: [...LOAN_APPLICATION_STATUSES],
      default: "SUBMITTED",
      index: true,
    },
    closureReason: { type: String, default: null },
    assignedStaffUserId: { type: String, default: null, index: true },
    assignedPartnerId: { type: String, default: null, index: true },
    assignedPartnerCode: { type: String, default: null },
    documentChecklist: { type: Schema.Types.Mixed, default: () => [] },
    sourceContext: { type: String, default: "HOME_LOANS_PORTAL" },
    lastPartnerUpdateAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "loan_applications", versionKey: false, id: false }
);

loanApplicationSchema.index({ applicantUserId: 1, createdAt: -1 });
loanApplicationSchema.index({ status: 1, createdAt: -1 });

const loanApplicationEventSchema = new Schema<LoanApplicationEventDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    applicationId: { type: String, required: true, index: true },
    eventType: { type: String, required: true },
    actorType: {
      type: String,
      enum: ["APPLICANT", "SUPER_ADMIN", "PARTNER_CALLBACK", "SYSTEM"],
      required: true,
    },
    actorId: { type: String, default: null },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, default: null },
    visibleToApplicant: { type: Boolean, default: true },
    applicantMessage: { type: String, required: true },
    internalNotes: { type: String, default: null },
    providerEventId: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "loan_application_events", versionKey: false, id: false }
);

loanApplicationEventSchema.index({ applicationId: 1, createdAt: -1 });
loanApplicationEventSchema.index(
  { providerEventId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerEventId: { $type: "string" } },
  }
);

const loanPartnerReferralSchema = new Schema<LoanPartnerReferralDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true },
    applicationId: { type: String, required: true, index: true },
    applicationRef: { type: String, required: true },
    partnerId: { type: String, required: true, index: true },
    partnerCode: { type: String, required: true },
    adapterType: {
      type: String,
      enum: ["MANUAL_REVIEW_QUEUE", "TEST_MOCK_ADAPTER"],
      required: true,
    },
    consentRecordSnapshot: { type: Schema.Types.Mixed, required: true },
    transmittedFieldNames: { type: [String], default: [] },
    partnerReferenceId: { type: String, default: null },
    referralStatus: {
      type: String,
      enum: [...LOAN_REFERRAL_STATUSES],
      default: "QUEUED",
      index: true,
    },
    partnerReportedStatus: { type: String, default: null },
    lastResponseSummary: { type: String, default: null },
    attemptCount: { type: Number, default: 1 },
    sentByAdminId: { type: String, default: null },
    sentAt: { type: Date, default: null },
    acknowledgedAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "loan_partner_referrals", versionKey: false, id: false }
);

loanPartnerReferralSchema.index(
  { partnerReferenceId: 1 },
  {
    unique: true,
    partialFilterExpression: { partnerReferenceId: { $type: "string" } },
  }
);

export const LendingPartnerModel: Model<LendingPartnerDoc> =
  (mongoose.models.LendingPartner as Model<LendingPartnerDoc> | undefined) ??
  mongoose.model<LendingPartnerDoc>(
    "LendingPartner",
    lendingPartnerSchema,
    "lending_partners"
  );

export const BankLoanProductModel: Model<BankLoanProductDoc> =
  (mongoose.models.BankLoanProduct as Model<BankLoanProductDoc> | undefined) ??
  mongoose.model<BankLoanProductDoc>(
    "BankLoanProduct",
    bankLoanProductSchema,
    "bank_loan_products"
  );

export const LoanApplicationModel: Model<LoanApplicationDoc> =
  (mongoose.models.LoanApplication as Model<LoanApplicationDoc> | undefined) ??
  mongoose.model<LoanApplicationDoc>(
    "LoanApplication",
    loanApplicationSchema,
    "loan_applications"
  );

export const LoanApplicationEventModel: Model<LoanApplicationEventDoc> =
  (mongoose.models.LoanApplicationEvent as
    | Model<LoanApplicationEventDoc>
    | undefined) ??
  mongoose.model<LoanApplicationEventDoc>(
    "LoanApplicationEvent",
    loanApplicationEventSchema,
    "loan_application_events"
  );

export const LoanPartnerReferralModel: Model<LoanPartnerReferralDoc> =
  (mongoose.models.LoanPartnerReferral as
    | Model<LoanPartnerReferralDoc>
    | undefined) ??
  mongoose.model<LoanPartnerReferralDoc>(
    "LoanPartnerReferral",
    loanPartnerReferralSchema,
    "loan_partner_referrals"
  );

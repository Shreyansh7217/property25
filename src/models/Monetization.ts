import mongoose, { Schema, type Model } from "mongoose";

/**
 * property25 — BE-09 Enterprise Monetization & Billing MongoDB Models
 *
 * Strictly separates:
 * 1. CommercialPlan & CommercialPlanVersion (immutable versioned definitions)
 * 2. CommercialPurchase (checkout order + frozen plan/tax snapshot)
 * 3. PaymentWebhookEvent (deduplicated, signature-verified provider events)
 * 4. CommercialEntitlement (server-verified quotas & capability grants)
 * 5. FeaturedPromotion (time-limited paid listing/project visibility)
 * 6. BillingRefund (provider-backed refund workflow)
 * 7. BillingInvoice & BillingCreditNote (GST-structured financial documents)
 * 8. CommercialSubscriptionMeta (enriched lifecycle metadata linked 1:1 with `subscriptions`)
 * 9. BillingAccountingConfig & BillingSequenceCounter (legal seller identity & atomic counters)
 *
 * Security: NEVER stores full card numbers, CVV, PINs, or raw provider API secrets.
 */

export const COMMERCIAL_ACCOUNT_TYPES = [
  "OWNER",
  "BROKER",
  "BROKER_AGENCY",
  "BUILDER_DEVELOPER",
] as const;
export type CommercialAccountType = (typeof COMMERCIAL_ACCOUNT_TYPES)[number];

export const COMMERCIAL_BILLING_MODELS = [
  "FREE_LISTING_POLICY",
  "ONE_TIME_LISTING_PACKAGE",
  "FEATURED_PROMOTION",
  "SUBSCRIPTION",
  "ADD_ON",
  "ADVERTISING_PACKAGE",
] as const;
export type CommercialBillingModel = (typeof COMMERCIAL_BILLING_MODELS)[number];

export const PLAN_PUBLICATION_STATUSES = [
  "DRAFT",
  "REVIEW_PENDING",
  "APPROVED_FOR_PUBLIC",
  "ARCHIVED",
] as const;
export type PlanPublicationStatus = (typeof PLAN_PUBLICATION_STATUSES)[number];

export const PLAN_VERSION_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "SUPERSEDED",
  "ARCHIVED",
] as const;
export type PlanVersionStatus = (typeof PLAN_VERSION_STATUSES)[number];

export const BILLING_INTERVALS = [
  "ONE_TIME",
  "MONTHLY",
  "QUARTERLY",
  "SEMI_ANNUAL",
  "ANNUAL",
] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const TAX_TREATMENTS = [
  "UNCONFIGURED_DRAFT",
  "TAX_EXCLUSIVE_GST",
  "TAX_INCLUSIVE_GST",
  "EXEMPT",
] as const;
export type TaxTreatment = (typeof TAX_TREATMENTS)[number];

export const PURCHASE_STATUSES = [
  "CREATED",
  "PENDING_PAYMENT",
  "AUTHORIZED",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
  "DISPUTED",
] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

export const ENTITLEMENT_CAPABILITY_TYPES = [
  "ACTIVE_LISTING_SLOTS",
  "FEATURED_LISTING_CREDITS",
  "PROMOTION_PASS",
  "ADD_ON_SLOTS",
  "FEATURE_ACCESS",
] as const;
export type EntitlementCapabilityType =
  (typeof ENTITLEMENT_CAPABILITY_TYPES)[number];

export const ENTITLEMENT_STATUSES = [
  "PENDING",
  "ACTIVE",
  "EXPIRED",
  "REVOKED",
  "CONSUMED",
  "REFUNDED",
] as const;
export type EntitlementStatus = (typeof ENTITLEMENT_STATUSES)[number];

export const PROMOTION_TYPES = [
  "FEATURED_LISTING",
  "SEARCH_RESULT_BOOST",
  "CITY_PLACEMENT",
  "CATEGORY_PLACEMENT",
  "HOMEPAGE_SPONSORED",
  "PROJECT_PROMOTION",
] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];

export const PROMOTION_APPROVAL_STATUSES = [
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "EXPIRED",
  "PAUSED",
  "CANCELLED",
] as const;
export type PromotionApprovalStatus =
  (typeof PROMOTION_APPROVAL_STATUSES)[number];

export const WEBHOOK_PROCESSING_STATUSES = [
  "RECEIVED",
  "PROCESSED",
  "IGNORED_DUPLICATE",
  "IGNORED_OUT_OF_ORDER",
  "FAILED",
  "NEEDS_RECONCILIATION",
] as const;
export type WebhookProcessingStatus =
  (typeof WEBHOOK_PROCESSING_STATUSES)[number];

export const REFUND_STATUSES = [
  "REQUESTED",
  "APPROVED_PENDING_PROVIDER",
  "PROVIDER_SUBMITTED",
  "PROCESSED",
  "FAILED",
  "REJECTED",
] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export const INVOICE_DOCUMENT_TYPES = [
  "DRAFT_ESTIMATE",
  "TAX_INVOICE",
] as const;
export type InvoiceDocumentType = (typeof INVOICE_DOCUMENT_TYPES)[number];

export const INVOICE_STATUSES = [
  "DRAFT",
  "ISSUED",
  "PARTIALLY_CREDITED",
  "CREDITED",
  "VOID",
] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const COMMERCIAL_SUBSCRIPTION_STATUSES = [
  "PENDING",
  "TRIALING",
  "ACTIVE",
  "PAST_DUE",
  "CANCELLED",
  "EXPIRED",
] as const;
export type CommercialSubscriptionStatus =
  (typeof COMMERCIAL_SUBSCRIPTION_STATUSES)[number];

export interface PlanEntitlementSpec {
  activeListingSlots: number;
  featuredListingCredits: number;
  promotionDurationDays: number;
  promotionType: PromotionType | null;
  allowedCategories: string[];
  allowedPurposes: string[];
  featureCapabilityKeys: string[];
  pendingCountsTowardQuota: boolean;
  renewalPolicy: "MANUAL_RENEWAL" | "PROVIDER_MANDATE_REQUIRED" | "NON_RENEWING";
}

export interface CommercialPlanDoc {
  _id: string;
  id: string;
  internalCode: string;
  publicName: string;
  description: string;
  eligibleAccountTypes: CommercialAccountType[];
  billingModel: CommercialBillingModel;
  currency: string;
  publicationStatus: PlanPublicationStatus;
  currentVersionNumber: number;
  currentVersionId: string | null;
  displayOrder: number;
  isTestFixture: boolean;
  metadata: Record<string, unknown>;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommercialPlanVersionDoc {
  _id: string;
  id: string;
  planId: string;
  planCode: string;
  versionNumber: number;
  baseAmountPaise: number;
  currency: string;
  taxTreatment: TaxTreatment;
  sacCode: string | null;
  gstRateBps: number | null;
  billingInterval: BillingInterval;
  durationDays: number;
  entitlementSpec: PlanEntitlementSpec;
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  supersededByVersionId: string | null;
  status: PlanVersionStatus;
  changeReason: string;
  createdById: string | null;
  createdAt: Date;
}

export interface PurchaseTaxSnapshot {
  taxTreatment: TaxTreatment;
  supplyType: "INTRA_STATE" | "INTER_STATE" | "UNCONFIGURED";
  sacCode: string | null;
  gstRateBps: number | null;
  cgstRateBps: number;
  cgstAmountPaise: number;
  sgstRateBps: number;
  sgstAmountPaise: number;
  igstRateBps: number;
  igstAmountPaise: number;
  totalTaxPaise: number;
  roundingAdjustmentPaise: number;
  isComplianceFinal: boolean;
  disclaimers: string[];
}

export interface CommercialPurchaseDoc {
  _id: string;
  id: string;
  idempotencyKey: string;
  purchaserUserId: string;
  organizationId: string | null;
  accountType: CommercialAccountType;
  planId: string;
  planCode: string;
  planVersionId: string;
  planVersionNumber: number;
  planSnapshot: {
    publicName: string;
    description: string;
    billingModel: CommercialBillingModel;
    billingInterval: BillingInterval;
    durationDays: number;
    entitlementSpec: PlanEntitlementSpec;
  };
  quantity: number;
  currency: string;
  baseAmountPaise: number;
  discountAmountPaise: number;
  taxableAmountPaise: number;
  taxAmountPaise: number;
  totalAmountPaise: number;
  taxSnapshot: PurchaseTaxSnapshot;
  buyerBillingStateCode: string | null;
  buyerGstin: string | null;
  status: PurchaseStatus;
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  providerOrderId: string | null;
  providerPaymentId: string | null;
  paymentId: string | null;
  subscriptionId: string | null;
  invoiceId: string | null;
  failureReason: string | null;
  expiresAt: Date;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentWebhookEventDoc {
  _id: string;
  id: string;
  provider: "RAZORPAY";
  providerEventId: string;
  eventType: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  providerSubscriptionId: string | null;
  providerRefundId: string | null;
  signatureVerified: boolean;
  payloadHash: string;
  sanitizedPayload: Record<string, unknown>;
  processingStatus: WebhookProcessingStatus;
  errorMessage: string | null;
  receivedAt: Date;
  processedAt: Date | null;
}

export interface ConsumedEntitlementResource {
  resourceType: "PROPERTY" | "PROJECT" | "PROMOTION";
  resourceId: string;
  idempotencyKey: string;
  units: number;
  consumedAt: Date;
}

export interface CommercialEntitlementDoc {
  _id: string;
  id: string;
  entitlementCode: string;
  ownerUserId: string;
  organizationId: string | null;
  purchaseId: string | null;
  subscriptionId: string | null;
  planVersionId: string | null;
  capabilityType: EntitlementCapabilityType;
  featureCapabilityKey: string | null;
  totalUnits: number;
  consumedUnits: number;
  reservedUnits: number;
  status: EntitlementStatus;
  validFrom: Date;
  validUntil: Date | null;
  consumedResources: ConsumedEntitlementResource[];
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface FeaturedPromotionDoc {
  _id: string;
  id: string;
  propertyId: string | null;
  projectId: string | null;
  purchaserUserId: string;
  organizationId: string | null;
  entitlementId: string;
  promotionType: PromotionType;
  targetCitySlug: string | null;
  targetCategorySlug: string | null;
  startsAt: Date;
  endsAt: Date;
  approvalStatus: PromotionApprovalStatus;
  sponsoredLabel: string;
  approvedById: string | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommercialSubscriptionMetaDoc {
  _id: string;
  id: string;
  subscriptionId: string;
  purchaserUserId: string;
  organizationId: string | null;
  accountType: CommercialAccountType;
  planId: string;
  planCode: string;
  planName: string;
  planVersionId: string;
  planVersionNumber: number;
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  providerSubscriptionId: string | null;
  billingInterval: BillingInterval;
  status: CommercialSubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  autoRenew: boolean;
  mandateAuthorized: boolean;
  cancelAtPeriodEnd: boolean;
  cancelledAt: Date | null;
  cancellationReason: string | null;
  failedRenewalCount: number;
  lastRenewalError: string | null;
  gracePeriodEndsAt: Date | null;
  pendingPlanChange: {
    targetPlanVersionId: string;
    changeType: "UPGRADE" | "DOWNGRADE";
    effectiveAt: Date;
    requiresPaymentConfirmation: boolean;
    requestedAt: Date;
  } | null;
  entitlementSnapshot: PlanEntitlementSpec;
  latestPurchaseId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BillingRefundDoc {
  _id: string;
  id: string;
  idempotencyKey: string;
  purchaseId: string;
  paymentId: string | null;
  provider: "RAZORPAY" | "TEST_SIMULATOR";
  providerPaymentId: string | null;
  providerRefundId: string | null;
  amountPaise: number;
  currency: string;
  reason: string;
  eligibilityNotes: string | null;
  status: RefundStatus;
  requestedById: string;
  reviewedById: string | null;
  reviewedAt: Date | null;
  processedAt: Date | null;
  creditNoteId: string | null;
  entitlementRevoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceLineItem {
  description: string;
  sacCode: string | null;
  quantity: number;
  unitPricePaise: number;
  taxableAmountPaise: number;
  cgstRateBps: number;
  cgstAmountPaise: number;
  sgstRateBps: number;
  sgstAmountPaise: number;
  igstRateBps: number;
  igstAmountPaise: number;
  lineTotalPaise: number;
}

export interface BillingInvoiceDoc {
  _id: string;
  id: string;
  invoiceNumber: string;
  financialYear: string;
  documentType: InvoiceDocumentType;
  isComplianceFinal: boolean;
  complianceDisclaimers: string[];
  purchaseId: string;
  paymentId: string | null;
  subscriptionId: string | null;
  purchaserUserId: string;
  organizationId: string | null;
  sellerSnapshot: {
    legalName: string | null;
    tradeName: string;
    address: string | null;
    stateCode: string | null;
    stateName: string | null;
    gstin: string | null;
    gstRegistrationStatus: "UNREGISTERED_OR_PENDING" | "REGISTERED_VERIFIED";
  };
  buyerSnapshot: {
    name: string;
    email: string | null;
    organizationName: string | null;
    billingAddress: string | null;
    stateCode: string | null;
    stateName: string | null;
    gstin: string | null;
  };
  placeOfSupplyStateCode: string | null;
  placeOfSupplyStateName: string | null;
  supplyType: "INTRA_STATE" | "INTER_STATE" | "UNCONFIGURED";
  reverseChargeApplicable: boolean;
  lineItems: InvoiceLineItem[];
  subtotalPaise: number;
  taxableAmountPaise: number;
  cgstTotalPaise: number;
  sgstTotalPaise: number;
  igstTotalPaise: number;
  totalTaxPaise: number;
  roundingAdjustmentPaise: number;
  grandTotalPaise: number;
  currency: string;
  paymentReference: string | null;
  status: InvoiceStatus;
  issuedAt: Date;
  creditNoteIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface BillingCreditNoteDoc {
  _id: string;
  id: string;
  creditNoteNumber: string;
  financialYear: string;
  isComplianceFinal: boolean;
  originalInvoiceId: string;
  originalInvoiceNumber: string;
  originalInvoiceDate: Date;
  refundId: string;
  purchaserUserId: string;
  organizationId: string | null;
  reason: string;
  taxableAdjustmentPaise: number;
  cgstAdjustmentPaise: number;
  sgstAdjustmentPaise: number;
  igstAdjustmentPaise: number;
  totalCreditPaise: number;
  currency: string;
  status: "DRAFT" | "ISSUED";
  issuedById: string;
  issuedAt: Date;
  createdAt: Date;
}

export interface FreeListingPolicyConfig {
  enforcementEnabled: boolean;
  allowanceByAccountType: Partial<Record<CommercialAccountType, number>>;
  eligibleCategories: string[];
  listingDurationDays: number | null;
  pendingCountsTowardQuota: boolean;
  renewalRule: "MANUAL_ONLY" | "ADMIN_REVIEWED";
}

export interface BillingAccountingConfigDoc {
  _id: string;
  id: string;
  legalSellerName: string | null;
  tradeName: string;
  billingAddressLine1: string | null;
  billingAddressLine2: string | null;
  city: string | null;
  stateCode: string | null;
  stateName: string | null;
  pincode: string | null;
  gstin: string | null;
  gstRegistrationStatus: "UNREGISTERED_OR_PENDING" | "REGISTERED_VERIFIED";
  invoicePrefix: string;
  creditNotePrefix: string;
  defaultTaxTreatment: TaxTreatment;
  defaultSacCode: string | null;
  defaultGstRateBps: number | null;
  eInvoicingApplicable: boolean;
  paymentProvider: "RAZORPAY";
  liveModeApproved: boolean;
  billingSupportEmail: string | null;
  refundPolicyUrl: string | null;
  gracePeriodDays: number | null;
  freeListingPolicy: FreeListingPolicyConfig;
  updatedById: string | null;
  updatedAt: Date;
}

export interface BillingSequenceCounterDoc {
  _id: string;
  seq: number;
  updatedAt: Date;
}

const commercialPlanSchema = new Schema<CommercialPlanDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    internalCode: { type: String, required: true, unique: true },
    publicName: { type: String, required: true },
    description: { type: String, default: "" },
    eligibleAccountTypes: {
      type: [String],
      enum: [...COMMERCIAL_ACCOUNT_TYPES],
      required: true,
    },
    billingModel: {
      type: String,
      enum: [...COMMERCIAL_BILLING_MODELS],
      required: true,
    },
    currency: { type: String, default: "INR" },
    publicationStatus: {
      type: String,
      enum: [...PLAN_PUBLICATION_STATUSES],
      default: "DRAFT",
      index: true,
    },
    currentVersionNumber: { type: Number, default: 1 },
    currentVersionId: { type: String, default: null },
    displayOrder: { type: Number, default: 100 },
    isTestFixture: { type: Boolean, default: false },
    metadata: { type: Schema.Types.Mixed, default: {} },
    createdById: { type: String, default: null },
    updatedById: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "commercial_plans", versionKey: false, id: false }
);

commercialPlanSchema.index({ publicationStatus: 1, displayOrder: 1 });

const commercialPlanVersionSchema = new Schema<CommercialPlanVersionDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    planId: { type: String, required: true, index: true },
    planCode: { type: String, required: true, index: true },
    versionNumber: { type: Number, required: true },
    baseAmountPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    taxTreatment: {
      type: String,
      enum: [...TAX_TREATMENTS],
      default: "UNCONFIGURED_DRAFT",
    },
    sacCode: { type: String, default: null },
    gstRateBps: { type: Number, default: null },
    billingInterval: {
      type: String,
      enum: [...BILLING_INTERVALS],
      default: "ONE_TIME",
    },
    durationDays: { type: Number, required: true, min: 1 },
    entitlementSpec: { type: Schema.Types.Mixed, required: true },
    effectiveFrom: { type: Date, required: true },
    effectiveUntil: { type: Date, default: null },
    supersededByVersionId: { type: String, default: null },
    status: {
      type: String,
      enum: [...PLAN_VERSION_STATUSES],
      default: "DRAFT",
    },
    changeReason: { type: String, default: "Initial version" },
    createdById: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "commercial_plan_versions", versionKey: false, id: false }
);

commercialPlanVersionSchema.index(
  { planId: 1, versionNumber: 1 },
  { unique: true }
);

const commercialPurchaseSchema = new Schema<CommercialPurchaseDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true },
    purchaserUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    accountType: {
      type: String,
      enum: [...COMMERCIAL_ACCOUNT_TYPES],
      required: true,
    },
    planId: { type: String, required: true, index: true },
    planCode: { type: String, required: true },
    planVersionId: { type: String, required: true },
    planVersionNumber: { type: Number, required: true },
    planSnapshot: { type: Schema.Types.Mixed, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    currency: { type: String, default: "INR" },
    baseAmountPaise: { type: Number, required: true, min: 0 },
    discountAmountPaise: { type: Number, default: 0, min: 0 },
    taxableAmountPaise: { type: Number, required: true, min: 0 },
    taxAmountPaise: { type: Number, default: 0, min: 0 },
    totalAmountPaise: { type: Number, required: true, min: 0 },
    taxSnapshot: { type: Schema.Types.Mixed, required: true },
    buyerBillingStateCode: { type: String, default: null },
    buyerGstin: { type: String, default: null },
    status: {
      type: String,
      enum: [...PURCHASE_STATUSES],
      default: "CREATED",
      index: true,
    },
    provider: {
      type: String,
      enum: ["RAZORPAY", "TEST_SIMULATOR"],
      default: "RAZORPAY",
    },
    providerOrderId: { type: String, default: null },
    providerPaymentId: { type: String, default: null },
    paymentId: { type: String, default: null },
    subscriptionId: { type: String, default: null },
    invoiceId: { type: String, default: null },
    failureReason: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    paidAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "commercial_purchases", versionKey: false, id: false }
);

commercialPurchaseSchema.index(
  { providerOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerOrderId: { $type: "string" } },
  }
);
commercialPurchaseSchema.index({ purchaserUserId: 1, createdAt: -1 });
commercialPurchaseSchema.index({ organizationId: 1, createdAt: -1 });

const paymentWebhookEventSchema = new Schema<PaymentWebhookEventDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    provider: { type: String, enum: ["RAZORPAY"], default: "RAZORPAY" },
    providerEventId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true, index: true },
    providerOrderId: { type: String, default: null, index: true },
    providerPaymentId: { type: String, default: null, index: true },
    providerSubscriptionId: { type: String, default: null, index: true },
    providerRefundId: { type: String, default: null },
    signatureVerified: { type: Boolean, required: true },
    payloadHash: { type: String, required: true },
    sanitizedPayload: { type: Schema.Types.Mixed, default: {} },
    processingStatus: {
      type: String,
      enum: [...WEBHOOK_PROCESSING_STATUSES],
      default: "RECEIVED",
      index: true,
    },
    errorMessage: { type: String, default: null },
    receivedAt: { type: Date, default: () => new Date() },
    processedAt: { type: Date, default: null },
  },
  { collection: "payment_webhook_events", versionKey: false, id: false }
);

const commercialEntitlementSchema = new Schema<CommercialEntitlementDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    entitlementCode: { type: String, required: true, unique: true },
    ownerUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    purchaseId: { type: String, default: null, index: true },
    subscriptionId: { type: String, default: null, index: true },
    planVersionId: { type: String, default: null },
    capabilityType: {
      type: String,
      enum: [...ENTITLEMENT_CAPABILITY_TYPES],
      required: true,
      index: true,
    },
    featureCapabilityKey: { type: String, default: null },
    totalUnits: { type: Number, required: true, min: 0 },
    consumedUnits: { type: Number, default: 0, min: 0 },
    reservedUnits: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: [...ENTITLEMENT_STATUSES],
      default: "PENDING",
      index: true,
    },
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, default: null, index: true },
    consumedResources: { type: Schema.Types.Mixed, default: () => [] },
    metadata: { type: Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "commercial_entitlements", versionKey: false, id: false }
);

commercialEntitlementSchema.index({
  ownerUserId: 1,
  organizationId: 1,
  capabilityType: 1,
  status: 1,
});

const featuredPromotionSchema = new Schema<FeaturedPromotionDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    propertyId: { type: String, default: null, index: true },
    projectId: { type: String, default: null, index: true },
    purchaserUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    entitlementId: { type: String, required: true, index: true },
    promotionType: {
      type: String,
      enum: [...PROMOTION_TYPES],
      required: true,
    },
    targetCitySlug: { type: String, default: null, index: true },
    targetCategorySlug: { type: String, default: null },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true, index: true },
    approvalStatus: {
      type: String,
      enum: [...PROMOTION_APPROVAL_STATUSES],
      default: "PENDING_REVIEW",
      index: true,
    },
    sponsoredLabel: { type: String, default: "Sponsored" },
    approvedById: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: null },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "featured_promotions", versionKey: false, id: false }
);

featuredPromotionSchema.index({
  propertyId: 1,
  promotionType: 1,
  approvalStatus: 1,
  endsAt: -1,
});

const commercialSubscriptionMetaSchema =
  new Schema<CommercialSubscriptionMetaDoc>(
    {
      _id: { type: String, required: true },
      id: { type: String, required: true, index: true },
      subscriptionId: { type: String, required: true, unique: true },
      purchaserUserId: { type: String, required: true, index: true },
      organizationId: { type: String, default: null, index: true },
      accountType: {
        type: String,
        enum: [...COMMERCIAL_ACCOUNT_TYPES],
        required: true,
      },
      planId: { type: String, required: true },
      planCode: { type: String, required: true },
      planName: { type: String, required: true },
      planVersionId: { type: String, required: true },
      planVersionNumber: { type: Number, required: true },
      provider: {
        type: String,
        enum: ["RAZORPAY", "TEST_SIMULATOR"],
        default: "RAZORPAY",
      },
      providerSubscriptionId: { type: String, default: null },
      billingInterval: {
        type: String,
        enum: [...BILLING_INTERVALS],
        required: true,
      },
      status: {
        type: String,
        enum: [...COMMERCIAL_SUBSCRIPTION_STATUSES],
        default: "PENDING",
        index: true,
      },
      currentPeriodStart: { type: Date, required: true },
      currentPeriodEnd: { type: Date, required: true, index: true },
      autoRenew: { type: Boolean, default: false },
      mandateAuthorized: { type: Boolean, default: false },
      cancelAtPeriodEnd: { type: Boolean, default: false },
      cancelledAt: { type: Date, default: null },
      cancellationReason: { type: String, default: null },
      failedRenewalCount: { type: Number, default: 0 },
      lastRenewalError: { type: String, default: null },
      gracePeriodEndsAt: { type: Date, default: null },
      pendingPlanChange: { type: Schema.Types.Mixed, default: null },
      entitlementSnapshot: { type: Schema.Types.Mixed, required: true },
      latestPurchaseId: { type: String, default: null },
      createdAt: { type: Date, default: () => new Date() },
      updatedAt: { type: Date, default: () => new Date() },
    },
    {
      collection: "commercial_subscription_records",
      versionKey: false,
      id: false,
    }
  );

commercialSubscriptionMetaSchema.index(
  { providerSubscriptionId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerSubscriptionId: { $type: "string" } },
  }
);

const billingRefundSchema = new Schema<BillingRefundDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true },
    purchaseId: { type: String, required: true, index: true },
    paymentId: { type: String, default: null, index: true },
    provider: {
      type: String,
      enum: ["RAZORPAY", "TEST_SIMULATOR"],
      default: "RAZORPAY",
    },
    providerPaymentId: { type: String, default: null },
    providerRefundId: { type: String, default: null },
    amountPaise: { type: Number, required: true, min: 1 },
    currency: { type: String, default: "INR" },
    reason: { type: String, required: true },
    eligibilityNotes: { type: String, default: null },
    status: {
      type: String,
      enum: [...REFUND_STATUSES],
      default: "REQUESTED",
      index: true,
    },
    requestedById: { type: String, required: true },
    reviewedById: { type: String, default: null },
    reviewedAt: { type: Date, default: null },
    processedAt: { type: Date, default: null },
    creditNoteId: { type: String, default: null },
    entitlementRevoked: { type: Boolean, default: false },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "billing_refunds", versionKey: false, id: false }
);

billingRefundSchema.index(
  { providerRefundId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerRefundId: { $type: "string" } },
  }
);

const billingInvoiceSchema = new Schema<BillingInvoiceDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true },
    financialYear: { type: String, required: true, index: true },
    documentType: {
      type: String,
      enum: [...INVOICE_DOCUMENT_TYPES],
      default: "DRAFT_ESTIMATE",
    },
    isComplianceFinal: { type: Boolean, default: false },
    complianceDisclaimers: { type: [String], default: [] },
    purchaseId: { type: String, required: true, unique: true },
    paymentId: { type: String, default: null, index: true },
    subscriptionId: { type: String, default: null, index: true },
    purchaserUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    sellerSnapshot: { type: Schema.Types.Mixed, required: true },
    buyerSnapshot: { type: Schema.Types.Mixed, required: true },
    placeOfSupplyStateCode: { type: String, default: null },
    placeOfSupplyStateName: { type: String, default: null },
    supplyType: {
      type: String,
      enum: ["INTRA_STATE", "INTER_STATE", "UNCONFIGURED"],
      default: "UNCONFIGURED",
    },
    reverseChargeApplicable: { type: Boolean, default: false },
    lineItems: { type: Schema.Types.Mixed, required: true },
    subtotalPaise: { type: Number, required: true, min: 0 },
    taxableAmountPaise: { type: Number, required: true, min: 0 },
    cgstTotalPaise: { type: Number, default: 0, min: 0 },
    sgstTotalPaise: { type: Number, default: 0, min: 0 },
    igstTotalPaise: { type: Number, default: 0, min: 0 },
    totalTaxPaise: { type: Number, default: 0, min: 0 },
    roundingAdjustmentPaise: { type: Number, default: 0 },
    grandTotalPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    paymentReference: { type: String, default: null },
    status: {
      type: String,
      enum: [...INVOICE_STATUSES],
      default: "DRAFT",
      index: true,
    },
    issuedAt: { type: Date, required: true },
    creditNoteIds: { type: [String], default: [] },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "billing_invoices", versionKey: false, id: false }
);

const billingCreditNoteSchema = new Schema<BillingCreditNoteDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    creditNoteNumber: { type: String, required: true, unique: true },
    financialYear: { type: String, required: true },
    isComplianceFinal: { type: Boolean, default: false },
    originalInvoiceId: { type: String, required: true, index: true },
    originalInvoiceNumber: { type: String, required: true },
    originalInvoiceDate: { type: Date, required: true },
    refundId: { type: String, required: true, unique: true },
    purchaserUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    reason: { type: String, required: true },
    taxableAdjustmentPaise: { type: Number, required: true, min: 0 },
    cgstAdjustmentPaise: { type: Number, default: 0, min: 0 },
    sgstAdjustmentPaise: { type: Number, default: 0, min: 0 },
    igstAdjustmentPaise: { type: Number, default: 0, min: 0 },
    totalCreditPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    status: { type: String, enum: ["DRAFT", "ISSUED"], default: "DRAFT" },
    issuedById: { type: String, required: true },
    issuedAt: { type: Date, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "billing_credit_notes", versionKey: false, id: false }
);

const billingAccountingConfigSchema = new Schema<BillingAccountingConfigDoc>(
  {
    _id: { type: String, required: true },
    id: { type: String, required: true, index: true },
    legalSellerName: { type: String, default: null },
    tradeName: { type: String, default: "PROPERTY25" },
    billingAddressLine1: { type: String, default: null },
    billingAddressLine2: { type: String, default: null },
    city: { type: String, default: null },
    stateCode: { type: String, default: null },
    stateName: { type: String, default: null },
    pincode: { type: String, default: null },
    gstin: { type: String, default: null },
    gstRegistrationStatus: {
      type: String,
      enum: ["UNREGISTERED_OR_PENDING", "REGISTERED_VERIFIED"],
      default: "UNREGISTERED_OR_PENDING",
    },
    invoicePrefix: { type: String, default: "LSF" },
    creditNotePrefix: { type: String, default: "LSF-CN" },
    defaultTaxTreatment: {
      type: String,
      enum: [...TAX_TREATMENTS],
      default: "UNCONFIGURED_DRAFT",
    },
    defaultSacCode: { type: String, default: null },
    defaultGstRateBps: { type: Number, default: null },
    eInvoicingApplicable: { type: Boolean, default: false },
    paymentProvider: { type: String, enum: ["RAZORPAY"], default: "RAZORPAY" },
    liveModeApproved: { type: Boolean, default: false },
    billingSupportEmail: { type: String, default: null },
    refundPolicyUrl: { type: String, default: null },
    gracePeriodDays: { type: Number, default: null },
    freeListingPolicy: {
      type: Schema.Types.Mixed,
      default: {
        enforcementEnabled: false,
        allowanceByAccountType: {},
        eligibleCategories: [],
        listingDurationDays: null,
        pendingCountsTowardQuota: true,
        renewalRule: "MANUAL_ONLY",
      },
    },
    updatedById: { type: String, default: null },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "billing_accounting_configs", versionKey: false, id: false }
);

const billingSequenceCounterSchema = new Schema<BillingSequenceCounterDoc>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { collection: "billing_sequence_counters", versionKey: false, id: false }
);

export const CommercialPlanModel: Model<CommercialPlanDoc> =
  (mongoose.models.CommercialPlan as Model<CommercialPlanDoc> | undefined) ??
  mongoose.model<CommercialPlanDoc>(
    "CommercialPlan",
    commercialPlanSchema,
    "commercial_plans"
  );

export const CommercialPlanVersionModel: Model<CommercialPlanVersionDoc> =
  (mongoose.models.CommercialPlanVersion as
    | Model<CommercialPlanVersionDoc>
    | undefined) ??
  mongoose.model<CommercialPlanVersionDoc>(
    "CommercialPlanVersion",
    commercialPlanVersionSchema,
    "commercial_plan_versions"
  );

export const CommercialPurchaseModel: Model<CommercialPurchaseDoc> =
  (mongoose.models.CommercialPurchase as
    | Model<CommercialPurchaseDoc>
    | undefined) ??
  mongoose.model<CommercialPurchaseDoc>(
    "CommercialPurchase",
    commercialPurchaseSchema,
    "commercial_purchases"
  );

export const PaymentWebhookEventModel: Model<PaymentWebhookEventDoc> =
  (mongoose.models.PaymentWebhookEvent as
    | Model<PaymentWebhookEventDoc>
    | undefined) ??
  mongoose.model<PaymentWebhookEventDoc>(
    "PaymentWebhookEvent",
    paymentWebhookEventSchema,
    "payment_webhook_events"
  );

export const CommercialEntitlementModel: Model<CommercialEntitlementDoc> =
  (mongoose.models.CommercialEntitlement as
    | Model<CommercialEntitlementDoc>
    | undefined) ??
  mongoose.model<CommercialEntitlementDoc>(
    "CommercialEntitlement",
    commercialEntitlementSchema,
    "commercial_entitlements"
  );

export const FeaturedPromotionModel: Model<FeaturedPromotionDoc> =
  (mongoose.models.FeaturedPromotion as
    | Model<FeaturedPromotionDoc>
    | undefined) ??
  mongoose.model<FeaturedPromotionDoc>(
    "FeaturedPromotion",
    featuredPromotionSchema,
    "featured_promotions"
  );

export const CommercialSubscriptionMetaModel: Model<CommercialSubscriptionMetaDoc> =
  (mongoose.models.CommercialSubscriptionMeta as
    | Model<CommercialSubscriptionMetaDoc>
    | undefined) ??
  mongoose.model<CommercialSubscriptionMetaDoc>(
    "CommercialSubscriptionMeta",
    commercialSubscriptionMetaSchema,
    "commercial_subscription_records"
  );

export const BillingRefundModel: Model<BillingRefundDoc> =
  (mongoose.models.BillingRefund as Model<BillingRefundDoc> | undefined) ??
  mongoose.model<BillingRefundDoc>(
    "BillingRefund",
    billingRefundSchema,
    "billing_refunds"
  );

export const BillingInvoiceModel: Model<BillingInvoiceDoc> =
  (mongoose.models.BillingInvoice as Model<BillingInvoiceDoc> | undefined) ??
  mongoose.model<BillingInvoiceDoc>(
    "BillingInvoice",
    billingInvoiceSchema,
    "billing_invoices"
  );

export const BillingCreditNoteModel: Model<BillingCreditNoteDoc> =
  (mongoose.models.BillingCreditNote as
    | Model<BillingCreditNoteDoc>
    | undefined) ??
  mongoose.model<BillingCreditNoteDoc>(
    "BillingCreditNote",
    billingCreditNoteSchema,
    "billing_credit_notes"
  );

export const BillingAccountingConfigModel: Model<BillingAccountingConfigDoc> =
  (mongoose.models.BillingAccountingConfig as
    | Model<BillingAccountingConfigDoc>
    | undefined) ??
  mongoose.model<BillingAccountingConfigDoc>(
    "BillingAccountingConfig",
    billingAccountingConfigSchema,
    "billing_accounting_configs"
  );

export const BillingSequenceCounterModel: Model<BillingSequenceCounterDoc> =
  (mongoose.models.BillingSequenceCounter as
    | Model<BillingSequenceCounterDoc>
    | undefined) ??
  mongoose.model<BillingSequenceCounterDoc>(
    "BillingSequenceCounter",
    billingSequenceCounterSchema,
    "billing_sequence_counters"
  );

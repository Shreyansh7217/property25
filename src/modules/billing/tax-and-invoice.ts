import { randomUUID } from "node:crypto";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  BillingAccountingConfigModel,
  BillingCreditNoteModel,
  BillingInvoiceModel,
  BillingSequenceCounterModel,
  type BillingAccountingConfigDoc,
  type BillingCreditNoteDoc,
  type BillingInvoiceDoc,
  type CommercialPurchaseDoc,
  type InvoiceLineItem,
  type PurchaseTaxSnapshot,
  type TaxTreatment,
} from "@/models/Monetization";
import { INDIAN_GSTIN_REGEX } from "@/validations/billing";
import { BillingNotFoundError, BillingValidationError } from "@/modules/billing/errors";
import { recordBillingAudit } from "@/modules/billing/audit";
import { renderCreditNotePdfBuffer, renderInvoicePdfBuffer } from "@/lib/pdf/invoice-pdf";

/**
 * property25 — Indian GST Calculation, Invoice Numbering & Credit Note Engine
 * (BE-09 Phases 32, 33, 34, 35, 48).
 *
 * Authoritative Statutory Principles (CBIC CGST Rules 2017):
 * - CGST Rule 46 mandatory invoice fields (supplier GSTIN, 16-char financial-year unique serial,
 *   recipient details, SAC code, taxable value, CGST/SGST or IGST breakdown, place of supply, RCM).
 * - CGST Rule 53 credit notes cross-referencing original invoice number & date without mutating
 *   issued invoices.
 * - NEVER hardcodes 18% GST or fabricates a business GSTIN!
 * - Whenever seller identity, GST registration, SAC code, or verified tax rate is missing,
 *   strictly marks document as `DRAFT_ESTIMATE` (`isComplianceFinal: false`) with explicit
 *   non-final compliance disclaimers.
 */

export const INDIAN_GST_STATE_CODES: Readonly<Record<string, string>> = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
};

export function resolveIndianStateName(stateCode: string | null | undefined): string | null {
  if (!stateCode) return null;
  return INDIAN_GST_STATE_CODES[stateCode.trim()] ?? null;
}

export function validateIndianGstin(
  gstin: string | null | undefined,
  expectedStateCode?: string | null
): { valid: boolean; reason: string | null; extractedStateCode: string | null } {
  if (!gstin) {
    return { valid: false, reason: "GSTIN not provided.", extractedStateCode: null };
  }
  const normalized = gstin.trim().toUpperCase();
  if (!INDIAN_GSTIN_REGEX.test(normalized)) {
    return {
      valid: false,
      reason: "GSTIN must match the 15-character Indian GSTIN format.",
      extractedStateCode: null,
    };
  }
  const statePrefix = normalized.slice(0, 2);
  if (!INDIAN_GST_STATE_CODES[statePrefix]) {
    return {
      valid: false,
      reason: `GSTIN state prefix "${statePrefix}" is not a recognized Indian GST state code.`,
      extractedStateCode: null,
    };
  }
  if (expectedStateCode && expectedStateCode !== statePrefix) {
    return {
      valid: false,
      reason: `GSTIN state prefix "${statePrefix}" does not match billing state code "${expectedStateCode}".`,
      extractedStateCode: statePrefix,
    };
  }
  return { valid: true, reason: null, extractedStateCode: statePrefix };
}

/**
 * Computes Indian Financial Year label (April 1 – March 31), e.g., FY2627.
 */
export function getIndianFinancialYearCode(referenceDate: Date = new Date()): string {
  const year = referenceDate.getUTCFullYear();
  const month = referenceDate.getUTCMonth() + 1; // 1..12
  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;
  return `FY${String(startYear).slice(-2)}${String(endYear).slice(-2)}`;
}

export interface TaxCalculationInput {
  baseAmountPaise: number;
  quantity: number;
  taxTreatment: TaxTreatment;
  gstRateBps: number | null; // e.g., 1800 = 18.00%; MUST be explicitly supplied — never assumed!
  sacCode: string | null;
  sellerConfig: Pick<
    BillingAccountingConfigDoc,
    | "legalSellerName"
    | "billingAddressLine1"
    | "stateCode"
    | "gstin"
    | "gstRegistrationStatus"
  >;
  buyerStateCode: string | null;
}

export interface TaxCalculationResult {
  baseAmountPaise: number;
  taxableAmountPaise: number;
  totalTaxPaise: number;
  totalAmountPaise: number;
  taxSnapshot: PurchaseTaxSnapshot;
}

/**
 * Pure, deterministic Indian GST arithmetic calculator in integer paise.
 *
 * Strictly separates software arithmetic from legal compliance:
 * - Never invents a default GST rate when `gstRateBps` is null or `taxTreatment === "UNCONFIGURED_DRAFT"`.
 * - Intra-state supply (`sellerStateCode === placeOfSupplyStateCode`): splits rate equally into CGST + SGST.
 * - Inter-state supply (`sellerStateCode !== placeOfSupplyStateCode`): applies full rate as IGST.
 * - Flags `isComplianceFinal = false` whenever seller legal name, address, verified GSTIN, SAC code,
 *   or state code is missing.
 */
export function calculateIndianGstTotals(
  input: TaxCalculationInput
): TaxCalculationResult {
  if (!Number.isInteger(input.baseAmountPaise) || input.baseAmountPaise < 0) {
    throw new BillingValidationError("baseAmountPaise must be a non-negative integer.");
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    throw new BillingValidationError("quantity must be an integer >= 1.");
  }

  const grossBasePaise = input.baseAmountPaise * input.quantity;
  const disclaimers: string[] = [];

  const sellerState = input.sellerConfig.stateCode?.trim() || null;
  const placeOfSupply = input.buyerStateCode?.trim() || sellerState;

  const hasVerifiedSellerIdentity = Boolean(
    input.sellerConfig.legalSellerName &&
      input.sellerConfig.billingAddressLine1 &&
      sellerState &&
      INDIAN_GST_STATE_CODES[sellerState]
  );

  const gstinCheck =
    input.sellerConfig.gstRegistrationStatus === "REGISTERED_VERIFIED"
      ? validateIndianGstin(input.sellerConfig.gstin, sellerState)
      : { valid: false, reason: "Seller GST registration not yet verified.", extractedStateCode: null };

  if (!hasVerifiedSellerIdentity) {
    disclaimers.push(
      "Seller legal name, billing address, or state code is incomplete; document generated as non-final draft."
    );
  }
  if (!gstinCheck.valid) {
    disclaimers.push(
      "Seller GSTIN is not verified/registered; not a statutory GST tax invoice."
    );
  }

  // Case 1: UNCONFIGURED_DRAFT or EXEMPT or zero amount
  if (
    input.taxTreatment === "UNCONFIGURED_DRAFT" ||
    input.taxTreatment === "EXEMPT" ||
    grossBasePaise === 0
  ) {
    if (input.taxTreatment === "UNCONFIGURED_DRAFT") {
      disclaimers.push(
        "Tax treatment is UNCONFIGURED_DRAFT. Applicable GST rate and SAC classification require Chartered Accountant / legal review before live billing."
      );
    }
    return {
      baseAmountPaise: grossBasePaise,
      taxableAmountPaise: grossBasePaise,
      totalTaxPaise: 0,
      totalAmountPaise: grossBasePaise,
      taxSnapshot: {
        taxTreatment: input.taxTreatment,
        supplyType: "UNCONFIGURED",
        sacCode: input.sacCode,
        gstRateBps: input.taxTreatment === "EXEMPT" ? 0 : null,
        cgstRateBps: 0,
        cgstAmountPaise: 0,
        sgstRateBps: 0,
        sgstAmountPaise: 0,
        igstRateBps: 0,
        igstAmountPaise: 0,
        totalTaxPaise: 0,
        roundingAdjustmentPaise: 0,
        isComplianceFinal:
          input.taxTreatment === "EXEMPT" && hasVerifiedSellerIdentity && Boolean(input.sacCode),
        disclaimers,
      },
    };
  }

  // Case 2: GST configured (TAX_EXCLUSIVE_GST or TAX_INCLUSIVE_GST)
  if (
    input.gstRateBps === null ||
    input.gstRateBps === undefined ||
    !Number.isInteger(input.gstRateBps) ||
    input.gstRateBps < 0 ||
    input.gstRateBps > 2800
  ) {
    throw new BillingValidationError(
      "Explicit reviewed gstRateBps (0..2800) is required when taxTreatment is TAX_EXCLUSIVE_GST or TAX_INCLUSIVE_GST.",
      "UNSUPPORTED_TAX_CONFIGURATION"
    );
  }

  if (!sellerState || !placeOfSupply || !INDIAN_GST_STATE_CODES[sellerState] || !INDIAN_GST_STATE_CODES[placeOfSupply]) {
    throw new BillingValidationError(
      "Valid Indian GST state codes for seller and place of supply are required for GST calculation.",
      "MISSING_TAX_JURISDICTION"
    );
  }

  if (!input.sacCode) {
    disclaimers.push("SAC code not configured on plan version; verify Chapter 99 SAC before issuing statutory tax invoices.");
  }

  const rateBps = input.gstRateBps;
  const isIntraState = sellerState === placeOfSupply;
  const supplyType: "INTRA_STATE" | "INTER_STATE" = isIntraState
    ? "INTRA_STATE"
    : "INTER_STATE";

  let taxableAmountPaise = grossBasePaise;
  let totalTaxPaise = 0;
  let totalAmountPaise = grossBasePaise;

  if (input.taxTreatment === "TAX_EXCLUSIVE_GST") {
    taxableAmountPaise = grossBasePaise;
    totalTaxPaise = Math.round((taxableAmountPaise * rateBps) / 10_000);
    totalAmountPaise = taxableAmountPaise + totalTaxPaise;
  } else {
    // TAX_INCLUSIVE_GST: grossBasePaise already includes tax
    totalAmountPaise = grossBasePaise;
    taxableAmountPaise = Math.round((grossBasePaise * 10_000) / (10_000 + rateBps));
    totalTaxPaise = totalAmountPaise - taxableAmountPaise;
  }

  let cgstRateBps = 0;
  let sgstRateBps = 0;
  let igstRateBps = 0;
  let cgstAmountPaise = 0;
  let sgstAmountPaise = 0;
  let igstAmountPaise = 0;

  if (isIntraState) {
    cgstRateBps = Math.floor(rateBps / 2);
    sgstRateBps = rateBps - cgstRateBps;
    cgstAmountPaise = Math.floor(totalTaxPaise / 2);
    sgstAmountPaise = totalTaxPaise - cgstAmountPaise;
  } else {
    igstRateBps = rateBps;
    igstAmountPaise = totalTaxPaise;
  }

  const isComplianceFinal =
    hasVerifiedSellerIdentity && gstinCheck.valid && Boolean(input.sacCode);

  return {
    baseAmountPaise: grossBasePaise,
    taxableAmountPaise,
    totalTaxPaise,
    totalAmountPaise,
    taxSnapshot: {
      taxTreatment: input.taxTreatment,
      supplyType,
      sacCode: input.sacCode,
      gstRateBps: rateBps,
      cgstRateBps,
      cgstAmountPaise,
      sgstRateBps,
      sgstAmountPaise,
      igstRateBps,
      igstAmountPaise,
      totalTaxPaise,
      roundingAdjustmentPaise: 0,
      isComplianceFinal,
      disclaimers,
    },
  };
}

export async function getDefaultAccountingConfig(): Promise<BillingAccountingConfigDoc> {
  await connectToMongoDB();
  const existing = await BillingAccountingConfigModel.findById("default").lean();
  if (existing) {
    return existing as BillingAccountingConfigDoc;
  }

  const fallback: BillingAccountingConfigDoc = {
    _id: "default",
    id: "default",
    legalSellerName: null,
    tradeName: "PROPERTY25",
    billingAddressLine1: null,
    billingAddressLine2: null,
    city: null,
    stateCode: null,
    stateName: null,
    pincode: null,
    gstin: null,
    gstRegistrationStatus: "UNREGISTERED_OR_PENDING",
    invoicePrefix: "LSF",
    creditNotePrefix: "LSF-CN",
    defaultTaxTreatment: "UNCONFIGURED_DRAFT",
    defaultSacCode: null,
    defaultGstRateBps: null,
    eInvoicingApplicable: false,
    paymentProvider: "RAZORPAY",
    liveModeApproved: false,
    billingSupportEmail: null,
    refundPolicyUrl: null,
    gracePeriodDays: null,
    freeListingPolicy: {
      enforcementEnabled: false,
      allowanceByAccountType: {},
      eligibleCategories: [],
      listingDurationDays: null,
      pendingCountsTowardQuota: true,
      renewalRule: "MANUAL_ONLY",
    },
    updatedById: null,
    updatedAt: new Date(),
  };

  return fallback;
}

/**
 * Generates an atomic, concurrency-safe sequential invoice or credit-note number
 * within the current Indian financial year (<= 16 characters per CGST Rule 46).
 */
export async function nextControlledDocumentNumber(params: {
  kind: "INVOICE" | "CREDIT_NOTE";
  prefix: string;
  isComplianceFinal: boolean;
  issueDate?: Date;
}): Promise<{ number: string; financialYear: string }> {
  await connectToMongoDB();
  const fy = getIndianFinancialYearCode(params.issueDate ?? new Date());
  const modeTag = params.isComplianceFinal ? "" : "D";
  const counterKey = `${params.kind}:${fy}:${modeTag || "TAX"}`;

  const counter = await BillingSequenceCounterModel.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { seq: 1 }, $set: { updatedAt: new Date() } },
    { upsert: true, new: true }
  ).lean();

  const seq = counter?.seq ?? 1;
  const cleanPrefix = params.prefix.replace(/[^A-Z0-9]/g, "").slice(0, 4) || "LSF";
  const fyShort = fy.replace("FY", ""); // e.g., 2627
  const seqStr = String(seq).padStart(5, "0");
  // Format fits cleanly within CGST Rule 46 16-character ceiling, e.g. LSF/2627/00001 or LSFD/2627/00001
  const number = `${cleanPrefix}${modeTag}/${fyShort}/${seqStr}`;
  return { number, financialYear: fy };
}

/**
 * Idempotently issues a BillingInvoice for a verified PAID purchase.
 * Enforces 1 invoice per purchaseId (unique index on `purchaseId`).
 * Never marks an invoice ISSUED unless the purchase is genuinely PAID.
 */
export async function issueInvoiceForVerifiedPurchase(params: {
  purchase: CommercialPurchaseDoc;
  buyerName: string;
  buyerEmail: string | null;
  buyerOrganizationName: string | null;
  buyerBillingAddress: string | null;
  actorId: string | null;
}): Promise<BillingInvoiceDoc> {
  await connectToMongoDB();

  if (params.purchase.status !== "PAID") {
    throw new BillingValidationError(
      `Cannot issue an invoice for purchase in status "${params.purchase.status}". Payment must be verified CAPTURED/PAID first.`,
      "PURCHASE_NOT_PAID"
    );
  }

  // Idempotency: return existing invoice if already issued for this purchase
  const existing = await BillingInvoiceModel.findOne({
    purchaseId: params.purchase.id,
  }).lean();
  if (existing) {
    return existing as BillingInvoiceDoc;
  }

  const sellerConfig = await getDefaultAccountingConfig();
  const isComplianceFinal = params.purchase.taxSnapshot.isComplianceFinal;
  const issueDate = params.purchase.paidAt ?? new Date();

  const { number: invoiceNumber, financialYear } = await nextControlledDocumentNumber({
    kind: "INVOICE",
    prefix: sellerConfig.invoicePrefix,
    isComplianceFinal,
    issueDate,
  });

  const sellerAddressParts = [
    sellerConfig.billingAddressLine1,
    sellerConfig.billingAddressLine2,
    sellerConfig.city,
    sellerConfig.stateName,
    sellerConfig.pincode,
  ].filter(Boolean);

  const unitPricePaise = Math.round(
    params.purchase.taxableAmountPaise / Math.max(1, params.purchase.quantity)
  );

  const lineItems: InvoiceLineItem[] = [
    {
      description: `${params.purchase.planSnapshot.publicName} (v${params.purchase.planVersionNumber})`,
      sacCode: params.purchase.taxSnapshot.sacCode,
      quantity: params.purchase.quantity,
      unitPricePaise,
      taxableAmountPaise: params.purchase.taxableAmountPaise,
      cgstRateBps: params.purchase.taxSnapshot.cgstRateBps,
      cgstAmountPaise: params.purchase.taxSnapshot.cgstAmountPaise,
      sgstRateBps: params.purchase.taxSnapshot.sgstRateBps,
      sgstAmountPaise: params.purchase.taxSnapshot.sgstAmountPaise,
      igstRateBps: params.purchase.taxSnapshot.igstRateBps,
      igstAmountPaise: params.purchase.taxSnapshot.igstAmountPaise,
      lineTotalPaise: params.purchase.totalAmountPaise,
    },
  ];

  const placeOfSupplyCode =
    params.purchase.buyerBillingStateCode ?? sellerConfig.stateCode ?? null;

  const id = `inv_${randomUUID()}`;
  const doc: BillingInvoiceDoc = {
    _id: id,
    id,
    invoiceNumber,
    financialYear,
    documentType: isComplianceFinal ? "TAX_INVOICE" : "DRAFT_ESTIMATE",
    isComplianceFinal,
    complianceDisclaimers: params.purchase.taxSnapshot.disclaimers,
    purchaseId: params.purchase.id,
    paymentId: params.purchase.paymentId,
    subscriptionId: params.purchase.subscriptionId,
    purchaserUserId: params.purchase.purchaserUserId,
    organizationId: params.purchase.organizationId,
    sellerSnapshot: {
      legalName: sellerConfig.legalSellerName,
      tradeName: sellerConfig.tradeName || "PROPERTY25",
      address: sellerAddressParts.length > 0 ? sellerAddressParts.join(", ") : null,
      stateCode: sellerConfig.stateCode,
      stateName:
        sellerConfig.stateName ?? resolveIndianStateName(sellerConfig.stateCode),
      gstin: sellerConfig.gstin,
      gstRegistrationStatus: sellerConfig.gstRegistrationStatus,
    },
    buyerSnapshot: {
      name: params.buyerName,
      email: params.buyerEmail,
      organizationName: params.buyerOrganizationName,
      billingAddress: params.buyerBillingAddress,
      stateCode: params.purchase.buyerBillingStateCode,
      stateName: resolveIndianStateName(params.purchase.buyerBillingStateCode),
      gstin: params.purchase.buyerGstin,
    },
    placeOfSupplyStateCode: placeOfSupplyCode,
    placeOfSupplyStateName: resolveIndianStateName(placeOfSupplyCode),
    supplyType: params.purchase.taxSnapshot.supplyType,
    reverseChargeApplicable: false,
    lineItems,
    subtotalPaise: params.purchase.baseAmountPaise,
    taxableAmountPaise: params.purchase.taxableAmountPaise,
    cgstTotalPaise: params.purchase.taxSnapshot.cgstAmountPaise,
    sgstTotalPaise: params.purchase.taxSnapshot.sgstAmountPaise,
    igstTotalPaise: params.purchase.taxSnapshot.igstAmountPaise,
    totalTaxPaise: params.purchase.taxAmountPaise,
    roundingAdjustmentPaise: params.purchase.taxSnapshot.roundingAdjustmentPaise,
    grandTotalPaise: params.purchase.totalAmountPaise,
    currency: params.purchase.currency,
    paymentReference: params.purchase.providerPaymentId ?? params.purchase.paymentId,
    status: isComplianceFinal ? "ISSUED" : "DRAFT",
    issuedAt: issueDate,
    creditNoteIds: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  try {
    await BillingInvoiceModel.create(doc);
  } catch (err: unknown) {
    // Handle concurrent race on unique `purchaseId`
    if (err && typeof err === "object" && "code" in err && (err as { code?: number }).code === 11000) {
      const winner = await BillingInvoiceModel.findOne({
        purchaseId: params.purchase.id,
      }).lean();
      if (winner) return winner as BillingInvoiceDoc;
    }
    throw err;
  }

  await recordBillingAudit({
    actorId: params.actorId,
    action: "billing.invoice.issued",
    entityType: "BillingInvoice",
    entityId: doc.id,
    nextState: {
      invoiceNumber: doc.invoiceNumber,
      documentType: doc.documentType,
      isComplianceFinal: doc.isComplianceFinal,
      grandTotalPaise: doc.grandTotalPaise,
      purchaseId: doc.purchaseId,
    },
  });

  return doc;
}

/**
 * Phase 35 — Issues a Credit Note referencing an original invoice without mutating
 * the original issued invoice's amount!
 */
export async function issueCreditNoteForRefund(params: {
  invoice: BillingInvoiceDoc;
  refundId: string;
  refundAmountPaise: number;
  reason: string;
  issuedById: string;
}): Promise<BillingCreditNoteDoc> {
  await connectToMongoDB();

  const existing = await BillingCreditNoteModel.findOne({
    refundId: params.refundId,
  }).lean();
  if (existing) {
    return existing as BillingCreditNoteDoc;
  }

  if (params.refundAmountPaise <= 0 || params.refundAmountPaise > params.invoice.grandTotalPaise) {
    throw new BillingValidationError(
      "Credit note amount must be greater than 0 and cannot exceed original invoice grand total."
    );
  }

  const sellerConfig = await getDefaultAccountingConfig();
  const { number: creditNoteNumber, financialYear } =
    await nextControlledDocumentNumber({
      kind: "CREDIT_NOTE",
      prefix: sellerConfig.creditNotePrefix,
      isComplianceFinal: params.invoice.isComplianceFinal,
    });

  // Proportional tax split matching original invoice
  const ratio =
    params.invoice.grandTotalPaise > 0
      ? params.refundAmountPaise / params.invoice.grandTotalPaise
      : 0;
  const cgstAdj = Math.round(params.invoice.cgstTotalPaise * ratio);
  const sgstAdj = Math.round(params.invoice.sgstTotalPaise * ratio);
  const igstAdj = Math.round(params.invoice.igstTotalPaise * ratio);
  const totalTaxAdj = cgstAdj + sgstAdj + igstAdj;
  const taxableAdj = Math.max(0, params.refundAmountPaise - totalTaxAdj);

  const id = `cn_${randomUUID()}`;
  const doc: BillingCreditNoteDoc = {
    _id: id,
    id,
    creditNoteNumber,
    financialYear,
    isComplianceFinal: params.invoice.isComplianceFinal,
    originalInvoiceId: params.invoice.id,
    originalInvoiceNumber: params.invoice.invoiceNumber,
    originalInvoiceDate: params.invoice.issuedAt,
    refundId: params.refundId,
    purchaserUserId: params.invoice.purchaserUserId,
    organizationId: params.invoice.organizationId,
    reason: params.reason,
    taxableAdjustmentPaise: taxableAdj,
    cgstAdjustmentPaise: cgstAdj,
    sgstAdjustmentPaise: sgstAdj,
    igstAdjustmentPaise: igstAdj,
    totalCreditPaise: params.refundAmountPaise,
    currency: params.invoice.currency,
    status: params.invoice.isComplianceFinal ? "ISSUED" : "DRAFT",
    issuedById: params.issuedById,
    issuedAt: new Date(),
    createdAt: new Date(),
  };

  await BillingCreditNoteModel.create(doc);

  // Append creditNoteId reference & update status ONLY — NEVER edit original invoice monetary amounts!
  const nextStatus =
    params.refundAmountPaise >= params.invoice.grandTotalPaise
      ? "CREDITED"
      : "PARTIALLY_CREDITED";
  await BillingInvoiceModel.updateOne(
    { _id: params.invoice.id },
    {
      $addToSet: { creditNoteIds: doc.id },
      $set: { status: nextStatus, updatedAt: new Date() },
    }
  );

  await recordBillingAudit({
    actorId: params.issuedById,
    action: "billing.credit_note.issued",
    entityType: "BillingCreditNote",
    entityId: doc.id,
    nextState: {
      creditNoteNumber: doc.creditNoteNumber,
      originalInvoiceNumber: doc.originalInvoiceNumber,
      refundId: doc.refundId,
      totalCreditPaise: doc.totalCreditPaise,
    },
  });

  return doc;
}

export function assertInvoiceAccess(
  actor: AuthorizationActor,
  invoice: Pick<BillingInvoiceDoc, "purchaserUserId" | "organizationId">
): void {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required to access invoices.", 401, "UNAUTHENTICATED");
  }
  if (actor.roles.includes("SUPER_ADMIN") || hasPermission(actor, "admin:access_dashboard")) {
    return;
  }
  if (invoice.organizationId) {
    const belongs = actor.organizations.some(
      (o) => o.organizationId === invoice.organizationId && o.isActive
    );
    if (!belongs) {
      throw new AuthorizationError(
        "You do not have access to another organization's invoices.",
        403,
        "FORBIDDEN"
      );
    }
    return;
  }
  if (invoice.purchaserUserId !== actor.userId) {
    throw new AuthorizationError(
      "You do not have permission to view this invoice.",
      403,
      "FORBIDDEN"
    );
  }
}

export async function getAuthorizedInvoiceById(
  actor: AuthorizationActor,
  invoiceId: string
): Promise<{ invoice: BillingInvoiceDoc; creditNotes: BillingCreditNoteDoc[] }> {
  await connectToMongoDB();
  const invoice = await BillingInvoiceModel.findById(invoiceId).lean();
  if (!invoice) {
    throw new BillingNotFoundError("Invoice not found.");
  }
  assertInvoiceAccess(actor, invoice as BillingInvoiceDoc);
  const creditNotes = await BillingCreditNoteModel.find({
    originalInvoiceId: invoice.id,
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    invoice: invoice as BillingInvoiceDoc,
    creditNotes: creditNotes as BillingCreditNoteDoc[],
  };
}

export async function generateAuthorizedInvoicePdf(
  actor: AuthorizationActor,
  invoiceId: string
): Promise<{ filename: string; buffer: Buffer }> {
  const { invoice } = await getAuthorizedInvoiceById(actor, invoiceId);
  const buffer = renderInvoicePdfBuffer(invoice);
  const safeName = invoice.invoiceNumber.replace(/[^A-Za-z0-9_-]/g, "_");
  return {
    filename: `${safeName}.pdf`,
    buffer,
  };
}

export { renderCreditNotePdfBuffer, renderInvoicePdfBuffer };

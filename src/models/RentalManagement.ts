import mongoose, { Schema, type Document, type Model } from "mongoose";

/**
 * property25 — BE-12 Enterprise Rental Property Management,
 * Digital Rent Agreements, Tenant Onboarding, KYC Readiness, Rent Ledgers,
 * Maintenance Tickets, Vendor Directory, Property Manager / NRI Delegation &
 * Private Document Storage MongoDB Models (Phases 04–39, 48, 51).
 */

export type TenancyLifecycleStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PENDING_EXECUTION"
  | "ACTIVE"
  | "RENEWAL_PENDING"
  | "TERMINATION_PENDING"
  | "TERMINATED"
  | "EXPIRED"
  | "CANCELLED";

export type TenancyPartyRole =
  | "LANDLORD"
  | "CO_LANDLORD"
  | "TENANT"
  | "CO_TENANT"
  | "AUTHORIZED_REPRESENTATIVE";

export type PartyContactSource =
  | "OWNER_PROVIDED"
  | "DIRECTLY_VERIFIED_BY_PARTY";

export type KycVerificationStatus =
  | "NOT_STARTED"
  | "PENDING"
  | "VERIFIED_BY_APPROVED_PROVIDER"
  | "NEEDS_REVIEW"
  | "FAILED"
  | "EXPIRED";

export type AgreementWorkflowStatus =
  | "DRAFT"
  | "UNDER_REVIEW"
  | "APPROVED_FOR_EXECUTION"
  | "PENDING_ESIGN"
  | "EXECUTED_RECORDED"
  | "SUPERSEDED"
  | "VOIDED";

export type LedgerEntryType =
  | "RENT_CHARGE"
  | "GATEWAY_PAYMENT_VERIFIED"
  | "MANUAL_PAYMENT_RECORDED"
  | "AUTHORIZED_ADJUSTMENT"
  | "WAIVER"
  | "REFUND"
  | "DEPOSIT_EXPECTED"
  | "DEPOSIT_RECEIVED"
  | "DEPOSIT_DEDUCTION_APPROVED"
  | "DEPOSIT_REFUNDED"
  | "REVERSAL";

export type LedgerVerificationSource =
  | "SYSTEM_SCHEDULE"
  | "PAYMENT_GATEWAY_VERIFIED"
  | "MANUAL_OWNER_VERIFIED"
  | "MANUAL_TENANT_CLAIMED_UNVERIFIED";

export type MaintenanceTicketStatus =
  | "OPEN"
  | "REVIEWED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELLED"
  | "REOPENED";

export type PropertyManagerPermission =
  | "VIEW_TENANCY"
  | "MANAGE_MAINTENANCE"
  | "VIEW_RENT_LEDGER"
  | "RECORD_MANUAL_PAYMENT"
  | "VIEW_DOCUMENTS";

export interface TenancyPartySubdoc {
  partyId: string;
  userId: string | null;
  partyRole: TenancyPartyRole;
  fullName: string;
  email: string;
  phone: string | null;
  contactSource: PartyContactSource;
  verificationState: "UNVERIFIED" | "CONTACT_VERIFIED";
  consentState: "PENDING" | "GRANTED" | "WITHDRAWN";
  consentedAt: Date | null;
}

export interface RentalTenancyDoc extends Document {
  tenancyId: string;
  propertyId: string;
  propertyTitleSnapshot: string;
  ownerUserId: string;
  organizationId: string | null;
  propertyManagerUserId: string | null;
  jurisdictionState: string;
  jurisdictionCity: string;
  propertyTimezone: string; // Canonical IANA timezone e.g. Asia/Kolkata
  parties: TenancyPartySubdoc[];
  leaseStartDate: string; // Canonical YYYY-MM-DD (timezone-safe!)
  leaseEndDate: string; // Canonical YYYY-MM-DD (timezone-safe!)
  durationMonths: number;
  monthlyRentInr: number;
  rentCurrency: "INR";
  rentDueDay: number; // 1..28
  securityDepositInr: number;
  paymentFrequency: "MONTHLY";
  prorationAuthorized: boolean;
  maintenanceResponsibility: string;
  lateFeePolicy: {
    enabled: boolean; // Always false until legal/statutory policy approved
    ruleSummary: string;
  };
  status: TenancyLifecycleStatus;
  isNriOwnerManaged: boolean;
  ownerResidenceCountry: string | null;
  activeAgreementId: string | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantInvitationDoc extends Document {
  invitationId: string;
  tenancyId: string;
  propertyId: string;
  invitedByUserId: string;
  recipientEmail: string;
  recipientName: string;
  tokenHash: string; // SHA-256 only; plaintext token is never stored
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  expiresAt: Date;
  acceptedByUserId: string | null;
  acceptedAt: Date | null;
  consentVersion: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantKycVerificationDoc extends Document {
  verificationId: string;
  tenancyId: string;
  userId: string;
  partyId: string;
  providerCode: "UNCONFIGURED" | "TEST_MOCK_KYC_PROVIDER";
  providerReferenceId: string | null;
  status: KycVerificationStatus;
  consentRecordedAt: Date | null;
  evidenceSummary: string | null; // Minimized non-sensitive summary only!
  expiresAt: Date | null;
  retentionDeleteAfter: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AgreementVersionSubdoc {
  versionNumber: number;
  status: AgreementWorkflowStatus;
  templateCode: string;
  clauses: Array<{
    sectionKey: string;
    heading: string;
    body: string;
  }>;
  contentHashSha256: string;
  amendmentReason: string | null;
  createdByUserId: string;
  createdAt: Date;
}

export interface RentalAgreementDoc extends Document {
  agreementId: string;
  tenancyId: string;
  propertyId: string;
  jurisdictionState: string;
  templateCode: string;
  currentVersionNumber: number;
  status: AgreementWorkflowStatus;
  stampDutyAssessment: {
    status: "REQUIRES_VERIFICATION" | "UNAVAILABLE";
    registrationCompulsory: boolean;
    statutoryCitation: string;
    advisoryNote: string;
  };
  eStampStatus: "NOT_STARTED" | "WAITING_FOR_PROVIDER";
  eSignStatus:
    | "NOT_STARTED"
    | "WAITING_FOR_PROVIDER"
    | "TEST_SIMULATED_SIGNED";
  eSignProviderRef: string | null;
  versions: AgreementVersionSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RentScheduleItemDoc extends Document {
  scheduleItemId: string;
  tenancyId: string;
  propertyId: string;
  scheduleVersion: number;
  periodKey: string; // YYYY-MM
  periodStartDate: string; // YYYY-MM-DD
  periodEndDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  isProrated: boolean;
  expectedAmountInr: number;
  currency: "INR";
  status: "SCHEDULED" | "PARTIALLY_PAID" | "PAID" | "WAIVED" | "VOIDED";
  createdAt: Date;
  updatedAt: Date;
}

export interface RentLedgerEntryDoc extends Document {
  entryId: string;
  idempotencyKey: string;
  tenancyId: string;
  propertyId: string;
  scheduleItemId: string | null;
  entryType: LedgerEntryType;
  amountInr: number;
  currency: "INR";
  direction: "DEBIT" | "CREDIT";
  isDepositBucket: boolean;
  verificationSource: LedgerVerificationSource;
  paymentMethod: string | null;
  externalReference: string | null;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  receiptNumber: string | null;
  recordedByUserId: string;
  paymentDate: string; // YYYY-MM-DD
  notes: string | null;
  createdAt: Date;
}

export interface MaintenanceActivitySubdoc {
  activityId: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  note: string;
  createdAt: Date;
}

export interface MaintenanceTicketDoc extends Document {
  ticketId: string;
  tenancyId: string;
  propertyId: string;
  submittedByUserId: string;
  category:
    | "PLUMBING"
    | "ELECTRICAL"
    | "APPLIANCE"
    | "STRUCTURAL"
    | "HVAC"
    | "PEST_CONTROL"
    | "GENERAL";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  title: string;
  description: string;
  status: MaintenanceTicketStatus;
  assignedManagerUserId: string | null;
  assignedVendorId: string | null;
  approvedEstimateInr: number | null;
  actualExpenseInr: number | null;
  invoiceReference: string | null;
  expensePaidBy: "OWNER" | "TENANT" | "MANAGER" | "UNSPECIFIED";
  expensePaymentStatus: "UNPAID" | "RECORDED_MANUAL" | "VERIFIED_PAID";
  reimbursementStatus: "NOT_APPLICABLE" | "PENDING" | "SETTLED";
  resolutionSummary: string | null;
  activities: MaintenanceActivitySubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MaintenanceVendorDoc extends Document {
  vendorId: string;
  organizationId: string | null;
  userId: string | null;
  businessName: string;
  serviceCategories: string[];
  serviceableCities: string[];
  authorizedContactEmail: string;
  authorizedContactPhone: string | null;
  verificationStatus:
    | "UNVERIFIED_DIRECTORY_ENTRY"
    | "APPROVED_CONTRACTED_VENDOR"
    | "SUSPENDED";
  contractualRelationshipNote: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PropertyManagerAssignmentDoc extends Document {
  assignmentId: string;
  propertyId: string;
  ownerUserId: string;
  managerUserId: string;
  organizationId: string | null;
  assignmentType: "PROPERTY_MANAGER" | "NRI_AUTHORIZED_REPRESENTATIVE";
  permissions: PropertyManagerPermission[];
  authorityEvidenceStatus:
    | "NONE"
    | "UPLOADED_UNVERIFIED"
    | "LEGALLY_VERIFIED";
  isNriRemoteDelegation: boolean;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  startsAt: Date;
  endsAt: Date | null;
  revokedAt: Date | null;
  revokedByUserId: string | null;
  revocationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RentalPrivateDocumentDoc extends Document {
  documentId: string;
  tenancyId: string;
  propertyId: string;
  ownerUserId: string;
  documentType:
    | "AGREEMENT_DRAFT_PDF"
    | "AGREEMENT_EXECUTED"
    | "DEPOSIT_RECEIPT"
    | "RENT_RECEIPT"
    | "MAINTENANCE_ATTACHMENT"
    | "KYC_EVIDENCE_METADATA";
  storageScope: "PRIVATE_VAULT_ONLY";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hash: string;
  retentionCategory: string;
  retentionDeleteAfter: Date | null;
  uploadedByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

const TenancyPartySchema = new Schema<TenancyPartySubdoc>(
  {
    partyId: { type: String, required: true },
    userId: { type: String, default: null },
    partyRole: {
      type: String,
      enum: [
        "LANDLORD",
        "CO_LANDLORD",
        "TENANT",
        "CO_TENANT",
        "AUTHORIZED_REPRESENTATIVE",
      ],
      required: true,
    },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: null },
    contactSource: {
      type: String,
      enum: ["OWNER_PROVIDED", "DIRECTLY_VERIFIED_BY_PARTY"],
      required: true,
    },
    verificationState: {
      type: String,
      enum: ["UNVERIFIED", "CONTACT_VERIFIED"],
      required: true,
      default: "UNVERIFIED",
    },
    consentState: {
      type: String,
      enum: ["PENDING", "GRANTED", "WITHDRAWN"],
      required: true,
      default: "PENDING",
    },
    consentedAt: { type: Date, default: null },
  },
  { _id: false }
);

const RentalTenancySchema = new Schema<RentalTenancyDoc>(
  {
    tenancyId: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, required: true, index: true },
    propertyTitleSnapshot: { type: String, required: true },
    ownerUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null, index: true },
    propertyManagerUserId: { type: String, default: null, index: true },
    jurisdictionState: { type: String, required: true, trim: true },
    jurisdictionCity: { type: String, required: true, trim: true },
    propertyTimezone: { type: String, required: true, default: "Asia/Kolkata" },
    parties: { type: [TenancyPartySchema], default: [] },
    leaseStartDate: { type: String, required: true },
    leaseEndDate: { type: String, required: true },
    durationMonths: { type: Number, required: true },
    monthlyRentInr: { type: Number, required: true },
    rentCurrency: { type: String, enum: ["INR"], required: true, default: "INR" },
    rentDueDay: { type: Number, required: true, min: 1, max: 28, default: 5 },
    securityDepositInr: { type: Number, required: true, min: 0 },
    paymentFrequency: { type: String, enum: ["MONTHLY"], required: true, default: "MONTHLY" },
    prorationAuthorized: { type: Boolean, required: true, default: false },
    maintenanceResponsibility: { type: String, required: true, trim: true },
    lateFeePolicy: {
      enabled: { type: Boolean, required: true, default: false },
      ruleSummary: {
        type: String,
        required: true,
        default: "Late fee auto-enforcement is disabled pending jurisdiction & legal approval.",
      },
    },
    status: {
      type: String,
      enum: [
        "DRAFT",
        "PENDING_REVIEW",
        "PENDING_EXECUTION",
        "ACTIVE",
        "RENEWAL_PENDING",
        "TERMINATION_PENDING",
        "TERMINATED",
        "EXPIRED",
        "CANCELLED",
      ],
      required: true,
      default: "DRAFT",
      index: true,
    },
    isNriOwnerManaged: { type: Boolean, required: true, default: false },
    ownerResidenceCountry: { type: String, default: null },
    activeAgreementId: { type: String, default: null },
    version: { type: Number, required: true, default: 1 },
  },
  { collection: "rental_tenancies", timestamps: true }
);

RentalTenancySchema.index({ propertyId: 1, status: 1 });
RentalTenancySchema.index({ "parties.userId": 1, status: 1 });

const TenantInvitationSchema = new Schema<TenantInvitationDoc>(
  {
    invitationId: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true },
    invitedByUserId: { type: String, required: true },
    recipientEmail: { type: String, required: true, trim: true, lowercase: true, index: true },
    recipientName: { type: String, required: true, trim: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "EXPIRED", "REVOKED"],
      required: true,
      default: "PENDING",
      index: true,
    },
    expiresAt: { type: Date, required: true },
    acceptedByUserId: { type: String, default: null },
    acceptedAt: { type: Date, default: null },
    consentVersion: { type: String, default: null },
  },
  { collection: "rental_tenant_invitations", timestamps: true }
);

const TenantKycVerificationSchema = new Schema<TenantKycVerificationDoc>(
  {
    verificationId: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    partyId: { type: String, required: true },
    providerCode: {
      type: String,
      enum: ["UNCONFIGURED", "TEST_MOCK_KYC_PROVIDER"],
      required: true,
      default: "UNCONFIGURED",
    },
    providerReferenceId: { type: String, default: null },
    status: {
      type: String,
      enum: [
        "NOT_STARTED",
        "PENDING",
        "VERIFIED_BY_APPROVED_PROVIDER",
        "NEEDS_REVIEW",
        "FAILED",
        "EXPIRED",
      ],
      required: true,
      default: "NOT_STARTED",
    },
    consentRecordedAt: { type: Date, default: null },
    evidenceSummary: { type: String, default: null },
    expiresAt: { type: Date, default: null },
    retentionDeleteAfter: { type: Date, default: null },
  },
  { collection: "rental_kyc_verifications", timestamps: true }
);

const AgreementVersionSchema = new Schema<AgreementVersionSubdoc>(
  {
    versionNumber: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "DRAFT",
        "UNDER_REVIEW",
        "APPROVED_FOR_EXECUTION",
        "PENDING_ESIGN",
        "EXECUTED_RECORDED",
        "SUPERSEDED",
        "VOIDED",
      ],
      required: true,
    },
    templateCode: { type: String, required: true },
    clauses: {
      type: [
        new Schema(
          {
            sectionKey: { type: String, required: true },
            heading: { type: String, required: true },
            body: { type: String, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    contentHashSha256: { type: String, required: true },
    amendmentReason: { type: String, default: null },
    createdByUserId: { type: String, required: true },
    createdAt: { type: Date, required: true },
  },
  { _id: false }
);

const RentalAgreementSchema = new Schema<RentalAgreementDoc>(
  {
    agreementId: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true, index: true },
    jurisdictionState: { type: String, required: true },
    templateCode: { type: String, required: true },
    currentVersionNumber: { type: Number, required: true, default: 1 },
    status: {
      type: String,
      enum: [
        "DRAFT",
        "UNDER_REVIEW",
        "APPROVED_FOR_EXECUTION",
        "PENDING_ESIGN",
        "EXECUTED_RECORDED",
        "SUPERSEDED",
        "VOIDED",
      ],
      required: true,
      default: "DRAFT",
      index: true,
    },
    stampDutyAssessment: {
      status: {
        type: String,
        enum: ["REQUIRES_VERIFICATION", "UNAVAILABLE"],
        required: true,
      },
      registrationCompulsory: { type: Boolean, required: true },
      statutoryCitation: { type: String, required: true },
      advisoryNote: { type: String, required: true },
    },
    eStampStatus: {
      type: String,
      enum: ["NOT_STARTED", "WAITING_FOR_PROVIDER"],
      required: true,
      default: "NOT_STARTED",
    },
    eSignStatus: {
      type: String,
      enum: ["NOT_STARTED", "WAITING_FOR_PROVIDER", "TEST_SIMULATED_SIGNED"],
      required: true,
      default: "NOT_STARTED",
    },
    eSignProviderRef: { type: String, default: null },
    versions: { type: [AgreementVersionSchema], default: [] },
  },
  { collection: "rental_agreements", timestamps: true }
);

const RentScheduleItemSchema = new Schema<RentScheduleItemDoc>(
  {
    scheduleItemId: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true, index: true },
    scheduleVersion: { type: Number, required: true, default: 1 },
    periodKey: { type: String, required: true },
    periodStartDate: { type: String, required: true },
    periodEndDate: { type: String, required: true },
    dueDate: { type: String, required: true },
    isProrated: { type: Boolean, required: true, default: false },
    expectedAmountInr: { type: Number, required: true },
    currency: { type: String, enum: ["INR"], required: true, default: "INR" },
    status: {
      type: String,
      enum: ["SCHEDULED", "PARTIALLY_PAID", "PAID", "WAIVED", "VOIDED"],
      required: true,
      default: "SCHEDULED",
      index: true,
    },
  },
  { collection: "rental_rent_schedules", timestamps: true }
);

RentScheduleItemSchema.index(
  { tenancyId: 1, periodKey: 1, scheduleVersion: 1 },
  { unique: true }
);

const RentLedgerEntrySchema = new Schema<RentLedgerEntryDoc>(
  {
    entryId: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true, index: true },
    scheduleItemId: { type: String, default: null, index: true },
    entryType: {
      type: String,
      enum: [
        "RENT_CHARGE",
        "GATEWAY_PAYMENT_VERIFIED",
        "MANUAL_PAYMENT_RECORDED",
        "AUTHORIZED_ADJUSTMENT",
        "WAIVER",
        "REFUND",
        "DEPOSIT_EXPECTED",
        "DEPOSIT_RECEIVED",
        "DEPOSIT_DEDUCTION_APPROVED",
        "DEPOSIT_REFUNDED",
        "REVERSAL",
      ],
      required: true,
      index: true,
    },
    amountInr: { type: Number, required: true },
    currency: { type: String, enum: ["INR"], required: true, default: "INR" },
    direction: { type: String, enum: ["DEBIT", "CREDIT"], required: true },
    isDepositBucket: { type: Boolean, required: true, default: false, index: true },
    verificationSource: {
      type: String,
      enum: [
        "SYSTEM_SCHEDULE",
        "PAYMENT_GATEWAY_VERIFIED",
        "MANUAL_OWNER_VERIFIED",
        "MANUAL_TENANT_CLAIMED_UNVERIFIED",
      ],
      required: true,
    },
    paymentMethod: { type: String, default: null },
    externalReference: { type: String, default: null },
    providerOrderId: { type: String, default: null, index: true },
    providerPaymentId: { type: String, default: null, index: true },
    receiptNumber: { type: String, default: null },
    recordedByUserId: { type: String, required: true },
    paymentDate: { type: String, required: true },
    notes: { type: String, default: null },
  },
  {
    collection: "rental_rent_ledger",
    timestamps: { createdAt: true, updatedAt: false }, // Append-only immutable ledger!
  }
);

RentLedgerEntrySchema.index({ tenancyId: 1, createdAt: 1 });

const MaintenanceActivitySchema = new Schema<MaintenanceActivitySubdoc>(
  {
    activityId: { type: String, required: true },
    actorUserId: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: null },
    note: { type: String, required: true },
    createdAt: { type: Date, required: true },
  },
  { _id: false }
);

const MaintenanceTicketSchema = new Schema<MaintenanceTicketDoc>(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true, index: true },
    submittedByUserId: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: [
        "PLUMBING",
        "ELECTRICAL",
        "APPLIANCE",
        "STRUCTURAL",
        "HVAC",
        "PEST_CONTROL",
        "GENERAL",
      ],
      required: true,
    },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      required: true,
      default: "MEDIUM",
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: [
        "OPEN",
        "REVIEWED",
        "ASSIGNED",
        "IN_PROGRESS",
        "RESOLVED",
        "CLOSED",
        "CANCELLED",
        "REOPENED",
      ],
      required: true,
      default: "OPEN",
      index: true,
    },
    assignedManagerUserId: { type: String, default: null, index: true },
    assignedVendorId: { type: String, default: null, index: true },
    approvedEstimateInr: { type: Number, default: null },
    actualExpenseInr: { type: Number, default: null },
    invoiceReference: { type: String, default: null },
    expensePaidBy: {
      type: String,
      enum: ["OWNER", "TENANT", "MANAGER", "UNSPECIFIED"],
      required: true,
      default: "UNSPECIFIED",
    },
    expensePaymentStatus: {
      type: String,
      enum: ["UNPAID", "RECORDED_MANUAL", "VERIFIED_PAID"],
      required: true,
      default: "UNPAID",
    },
    reimbursementStatus: {
      type: String,
      enum: ["NOT_APPLICABLE", "PENDING", "SETTLED"],
      required: true,
      default: "NOT_APPLICABLE",
    },
    resolutionSummary: { type: String, default: null },
    activities: { type: [MaintenanceActivitySchema], default: [] },
  },
  { collection: "rental_maintenance_tickets", timestamps: true }
);

const MaintenanceVendorSchema = new Schema<MaintenanceVendorDoc>(
  {
    vendorId: { type: String, required: true, unique: true, index: true },
    organizationId: { type: String, default: null, index: true },
    userId: { type: String, default: null, index: true },
    businessName: { type: String, required: true, trim: true },
    serviceCategories: { type: [String], default: [] },
    serviceableCities: { type: [String], default: [] },
    authorizedContactEmail: { type: String, required: true, trim: true, lowercase: true },
    authorizedContactPhone: { type: String, default: null },
    verificationStatus: {
      type: String,
      enum: [
        "UNVERIFIED_DIRECTORY_ENTRY",
        "APPROVED_CONTRACTED_VENDOR",
        "SUSPENDED",
      ],
      required: true,
      default: "UNVERIFIED_DIRECTORY_ENTRY",
    },
    contractualRelationshipNote: { type: String, required: true },
  },
  { collection: "rental_maintenance_vendors", timestamps: true }
);

const PropertyManagerAssignmentSchema = new Schema<PropertyManagerAssignmentDoc>(
  {
    assignmentId: { type: String, required: true, unique: true, index: true },
    propertyId: { type: String, required: true, index: true },
    ownerUserId: { type: String, required: true, index: true },
    managerUserId: { type: String, required: true, index: true },
    organizationId: { type: String, default: null },
    assignmentType: {
      type: String,
      enum: ["PROPERTY_MANAGER", "NRI_AUTHORIZED_REPRESENTATIVE"],
      required: true,
      default: "PROPERTY_MANAGER",
    },
    permissions: {
      type: [String],
      enum: [
        "VIEW_TENANCY",
        "MANAGE_MAINTENANCE",
        "VIEW_RENT_LEDGER",
        "RECORD_MANUAL_PAYMENT",
        "VIEW_DOCUMENTS",
      ],
      required: true,
    },
    authorityEvidenceStatus: {
      type: String,
      enum: ["NONE", "UPLOADED_UNVERIFIED", "LEGALLY_VERIFIED"],
      required: true,
      default: "NONE",
    },
    isNriRemoteDelegation: { type: Boolean, required: true, default: false },
    status: {
      type: String,
      enum: ["ACTIVE", "REVOKED", "EXPIRED"],
      required: true,
      default: "ACTIVE",
      index: true,
    },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    revokedByUserId: { type: String, default: null },
    revocationReason: { type: String, default: null },
  },
  { collection: "rental_manager_assignments", timestamps: true }
);

PropertyManagerAssignmentSchema.index({ propertyId: 1, managerUserId: 1, status: 1 });

const RentalPrivateDocumentSchema = new Schema<RentalPrivateDocumentDoc>(
  {
    documentId: { type: String, required: true, unique: true, index: true },
    tenancyId: { type: String, required: true, index: true },
    propertyId: { type: String, required: true, index: true },
    ownerUserId: { type: String, required: true, index: true },
    documentType: {
      type: String,
      enum: [
        "AGREEMENT_DRAFT_PDF",
        "AGREEMENT_EXECUTED",
        "DEPOSIT_RECEIPT",
        "RENT_RECEIPT",
        "MAINTENANCE_ATTACHMENT",
        "KYC_EVIDENCE_METADATA",
      ],
      required: true,
    },
    storageScope: {
      type: String,
      enum: ["PRIVATE_VAULT_ONLY"],
      required: true,
      default: "PRIVATE_VAULT_ONLY",
    },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    sha256Hash: { type: String, required: true },
    retentionCategory: { type: String, required: true },
    retentionDeleteAfter: { type: Date, default: null },
    uploadedByUserId: { type: String, required: true },
  },
  { collection: "rental_private_documents", timestamps: true }
);

export const RentalTenancyModel: Model<RentalTenancyDoc> =
  (mongoose.models.RentalTenancy as Model<RentalTenancyDoc>) ||
  mongoose.model<RentalTenancyDoc>("RentalTenancy", RentalTenancySchema);

export const TenantInvitationModel: Model<TenantInvitationDoc> =
  (mongoose.models.TenantInvitation as Model<TenantInvitationDoc>) ||
  mongoose.model<TenantInvitationDoc>("TenantInvitation", TenantInvitationSchema);

export const TenantKycVerificationModel: Model<TenantKycVerificationDoc> =
  (mongoose.models.TenantKycVerification as Model<TenantKycVerificationDoc>) ||
  mongoose.model<TenantKycVerificationDoc>(
    "TenantKycVerification",
    TenantKycVerificationSchema
  );

export const RentalAgreementModel: Model<RentalAgreementDoc> =
  (mongoose.models.RentalAgreement as Model<RentalAgreementDoc>) ||
  mongoose.model<RentalAgreementDoc>("RentalAgreement", RentalAgreementSchema);

export const RentScheduleItemModel: Model<RentScheduleItemDoc> =
  (mongoose.models.RentScheduleItem as Model<RentScheduleItemDoc>) ||
  mongoose.model<RentScheduleItemDoc>("RentScheduleItem", RentScheduleItemSchema);

export const RentLedgerEntryModel: Model<RentLedgerEntryDoc> =
  (mongoose.models.RentLedgerEntry as Model<RentLedgerEntryDoc>) ||
  mongoose.model<RentLedgerEntryDoc>("RentLedgerEntry", RentLedgerEntrySchema);

export const MaintenanceTicketModel: Model<MaintenanceTicketDoc> =
  (mongoose.models.MaintenanceTicket as Model<MaintenanceTicketDoc>) ||
  mongoose.model<MaintenanceTicketDoc>("MaintenanceTicket", MaintenanceTicketSchema);

export const MaintenanceVendorModel: Model<MaintenanceVendorDoc> =
  (mongoose.models.MaintenanceVendor as Model<MaintenanceVendorDoc>) ||
  mongoose.model<MaintenanceVendorDoc>("MaintenanceVendor", MaintenanceVendorSchema);

export const PropertyManagerAssignmentModel: Model<PropertyManagerAssignmentDoc> =
  (mongoose.models.PropertyManagerAssignment as Model<PropertyManagerAssignmentDoc>) ||
  mongoose.model<PropertyManagerAssignmentDoc>(
    "PropertyManagerAssignment",
    PropertyManagerAssignmentSchema
  );

export const RentalPrivateDocumentModel: Model<RentalPrivateDocumentDoc> =
  (mongoose.models.RentalPrivateDocument as Model<RentalPrivateDocumentDoc>) ||
  mongoose.model<RentalPrivateDocumentDoc>(
    "RentalPrivateDocument",
    RentalPrivateDocumentSchema
  );

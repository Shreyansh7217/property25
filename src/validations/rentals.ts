import { z } from "zod";

/**
 * property25 — Strict BE-12 Rental Management, Agreement, Ledger,
 * Maintenance & Manager Assignment Validation Schemas.
 *
 * PRIVACY GUARANTEE:
 * Strict `.strict()` object validation rejects sensitive unapproved identity
 * fields (Aadhaar, PAN, banking passwords, OTPs, CVVs) at the request boundary.
 */

const isoDateOnlyRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export const createTenancyDraftSchema = z
  .object({
    propertyId: z.string().trim().min(3).max(120),
    jurisdictionState: z.string().trim().min(2).max(80),
    jurisdictionCity: z.string().trim().min(2).max(80),
    propertyTimezone: z.string().trim().min(3).max(60).default("Asia/Kolkata"),
    leaseStartDate: z
      .string()
      .regex(isoDateOnlyRegex, "leaseStartDate must use canonical YYYY-MM-DD format."),
    leaseEndDate: z
      .string()
      .regex(isoDateOnlyRegex, "leaseEndDate must use canonical YYYY-MM-DD format."),
    monthlyRentInr: z.number().finite().positive().max(50_000_000),
    rentDueDay: z.number().int().min(1).max(28).default(5),
    securityDepositInr: z.number().finite().min(0).max(500_000_000),
    prorationAuthorized: z.boolean().default(false),
    maintenanceResponsibility: z
      .string()
      .trim()
      .min(3)
      .max(300)
      .default("Routine minor repairs by tenant; structural/major plumbing/electrical by landlord."),
    tenantParty: z
      .object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(160),
        phone: z.string().trim().min(8).max(20).optional().nullable(),
      })
      .strict()
      .optional(),
    isNriOwnerManaged: z.boolean().default(false),
    ownerResidenceCountry: z.string().trim().min(2).max(80).optional().nullable(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.leaseEndDate <= val.leaseStartDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["leaseEndDate"],
        message: "leaseEndDate must be strictly after leaseStartDate.",
      });
    }
  });

export type CreateTenancyDraftInput = z.infer<typeof createTenancyDraftSchema>;

export const updateTenancyLifecycleSchema = z
  .object({
    status: z
      .enum([
        "PENDING_REVIEW",
        "PENDING_EXECUTION",
        "ACTIVE",
        "RENEWAL_PENDING",
        "TERMINATION_PENDING",
        "TERMINATED",
        "EXPIRED",
        "CANCELLED",
      ])
      .optional(),
    monthlyRentInr: z.number().finite().positive().max(50_000_000).optional(),
    securityDepositInr: z.number().finite().min(0).max(500_000_000).optional(),
    maintenanceResponsibility: z.string().trim().min(3).max(300).optional(),
    executionConfirmationNote: z.string().trim().min(3).max(300).optional(),
  })
  .strict();

export const createTenantInvitationSchema = z
  .object({
    recipientName: z.string().trim().min(2).max(120),
    recipientEmail: z.string().trim().email().max(160),
    expiresInHours: z.number().int().min(1).max(168).default(72),
  })
  .strict();

export const acceptTenantInvitationSchema = z
  .object({
    token: z.string().trim().min(16).max(256),
    consentAccepted: z.literal(true, {
      errorMap: () => ({
        message: "Explicit tenant onboarding consent is required.",
      }),
    }),
    consentVersion: z.string().trim().min(2).max(40).default("LSF-TENANT-ONBOARD-V1"),
  })
  .strict();

export const createAgreementDraftSchema = z
  .object({
    templateCode: z.enum(["TEMPLATE_IN_RES_V1", "TEMPLATE_IN_LEAVE_LICENSE_V1"]).default("TEMPLATE_IN_RES_V1"),
    noticePeriodDays: z.number().int().min(15).max(180).default(30),
    lockInMonths: z.number().int().min(0).max(36).default(0),
    additionalClauses: z
      .array(
        z
          .object({
            heading: z.string().trim().min(3).max(120),
            body: z.string().trim().min(5).max(1500),
          })
          .strict()
      )
      .max(10)
      .default([]),
  })
  .strict();

export const updateAgreementDraftSchema = z
  .object({
    action: z.enum([
      "REVISE_CLAUSES",
      "MARK_UNDER_REVIEW",
      "APPROVE_FOR_EXECUTION",
      "REQUEST_ESIGN",
    ]),
    amendmentReason: z.string().trim().min(3).max(240).optional(),
    clauses: z
      .array(
        z
          .object({
            sectionKey: z.string().trim().min(2).max(60),
            heading: z.string().trim().min(3).max(120),
            body: z.string().trim().min(5).max(2000),
          })
          .strict()
      )
      .min(1)
      .max(20)
      .optional(),
  })
  .strict();

export const recordManualPaymentOrDepositSchema = z
  .object({
    action: z.enum([
      "GENERATE_SCHEDULE",
      "RECORD_MANUAL_RENT_PAYMENT",
      "RECORD_DEPOSIT_RECEIVED",
      "RECORD_DEPOSIT_DEDUCTION",
      "RECORD_DEPOSIT_REFUND",
      "RECORD_WAIVER_OR_ADJUSTMENT",
    ]),
    idempotencyKey: z.string().trim().min(6).max(120).optional(),
    scheduleItemId: z.string().trim().min(3).max(120).optional().nullable(),
    amountInr: z.number().finite().positive().max(500_000_000).optional(),
    paymentDate: z.string().regex(isoDateOnlyRegex).optional(),
    paymentMethod: z
      .enum(["NEFT", "IMPS", "RTGS", "UPI_OFFLINE", "CHEQUE", "BANK_TRANSFER", "OTHER"])
      .optional(),
    externalReference: z.string().trim().min(2).max(120).optional().nullable(),
    notes: z.string().trim().max(400).optional().nullable(),
  })
  .strict();

export const createMaintenanceTicketSchema = z
  .object({
    category: z.enum([
      "PLUMBING",
      "ELECTRICAL",
      "APPLIANCE",
      "STRUCTURAL",
      "HVAC",
      "PEST_CONTROL",
      "GENERAL",
    ]),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
    title: z.string().trim().min(4).max(140),
    description: z.string().trim().min(10).max(2000),
  })
  .strict();

export const updateMaintenanceTicketSchema = z
  .object({
    status: z
      .enum([
        "REVIEWED",
        "ASSIGNED",
        "IN_PROGRESS",
        "RESOLVED",
        "CLOSED",
        "CANCELLED",
        "REOPENED",
      ])
      .optional(),
    assignedManagerUserId: z.string().trim().min(2).max(120).optional().nullable(),
    assignedVendorId: z.string().trim().min(2).max(120).optional().nullable(),
    approvedEstimateInr: z.number().finite().min(0).max(50_000_000).optional().nullable(),
    actualExpenseInr: z.number().finite().min(0).max(50_000_000).optional().nullable(),
    invoiceReference: z.string().trim().max(120).optional().nullable(),
    expensePaidBy: z.enum(["OWNER", "TENANT", "MANAGER", "UNSPECIFIED"]).optional(),
    expensePaymentStatus: z.enum(["UNPAID", "RECORDED_MANUAL", "VERIFIED_PAID"]).optional(),
    resolutionSummary: z.string().trim().max(1000).optional().nullable(),
    note: z.string().trim().min(2).max(500).default("Status updated."),
  })
  .strict();

export const assignPropertyManagerSchema = z
  .object({
    propertyId: z.string().trim().min(3).max(120),
    managerUserId: z.string().trim().min(3).max(120),
    assignmentType: z
      .enum(["PROPERTY_MANAGER", "NRI_AUTHORIZED_REPRESENTATIVE"])
      .default("PROPERTY_MANAGER"),
    permissions: z
      .array(
        z.enum([
          "VIEW_TENANCY",
          "MANAGE_MAINTENANCE",
          "VIEW_RENT_LEDGER",
          "RECORD_MANUAL_PAYMENT",
          "VIEW_DOCUMENTS",
        ])
      )
      .min(1),
    isNriRemoteDelegation: z.boolean().default(false),
    endsAtIso: z.string().datetime().optional().nullable(),
  })
  .strict();

export const revokePropertyManagerSchema = z
  .object({
    assignmentId: z.string().trim().min(3).max(120),
    revocationReason: z.string().trim().min(3).max(240).default("Revoked by property owner."),
  })
  .strict();

export const createMaintenanceVendorSchema = z
  .object({
    businessName: z.string().trim().min(2).max(140),
    userId: z.string().trim().min(2).max(120).optional().nullable(),
    serviceCategories: z.array(z.string().trim().min(2).max(40)).min(1).max(10),
    serviceableCities: z.array(z.string().trim().min(2).max(60)).min(1).max(20),
    authorizedContactEmail: z.string().trim().email().max(160),
    authorizedContactPhone: z.string().trim().min(8).max(20).optional().nullable(),
    verificationStatus: z
      .enum(["UNVERIFIED_DIRECTORY_ENTRY", "APPROVED_CONTRACTED_VENDOR", "SUSPENDED"])
      .default("UNVERIFIED_DIRECTORY_ENTRY"),
    contractualRelationshipNote: z.string().trim().min(5).max(300),
  })
  .strict();

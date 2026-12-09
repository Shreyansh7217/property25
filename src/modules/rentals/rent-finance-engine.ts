import type {
  LedgerEntryType,
  LedgerVerificationSource,
} from "@/models/RentalManagement";
import { RentalValidationError } from "@/modules/rentals/errors";

/**
 * property25 — BE-12 Pure Deterministic Rent Schedule Engine,
 * Immutable Rent/Deposit Ledger Balance Calculator & Financial Reconciliation Engine
 * (Phases 23, 24, 27, 29, 30, 40, 49).
 *
 * TIMEZONE SAFETY (Phase 40):
 * All lease start, lease end, period start/end, and due dates operate on canonical
 * `YYYY-MM-DD` UTC calendar math so overseas browser timezones NEVER shift legal dates!
 */

export interface GeneratedRentPeriod {
  periodKey: string; // YYYY-MM
  periodStartDate: string; // YYYY-MM-DD
  periodEndDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  isProrated: boolean;
  expectedAmountInr: number;
}

function parseYmd(ymd: string): { y: number; m: number; d: number } {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) {
    throw new RentalValidationError(`Invalid canonical YYYY-MM-DD date: ${ymd}`);
  }
  return { y: parts[0]!, m: parts[1]!, d: parts[2]! };
}

function formatYmd(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function computeInclusiveDurationMonths(
  leaseStartDate: string,
  leaseEndDate: string
): number {
  const s = parseYmd(leaseStartDate);
  const e = parseYmd(leaseEndDate);
  const startUtc = Date.UTC(s.y, s.m - 1, s.d);
  const endUtc = Date.UTC(e.y, e.m - 1, e.d);
  if (endUtc <= startUtc) {
    throw new RentalValidationError("leaseEndDate must be after leaseStartDate.");
  }
  const days = Math.round((endUtc - startUtc) / 86_400_000) + 1;
  return Math.max(1, Math.round(days / 30.4375));
}

/**
 * Phase 23 — Deterministic Rent Schedule Generator.
 * - Handles month boundaries cleanly (Feb 28/29, 30/31 clamped to month length).
 * - Prevents overlapping periods.
 * - Applies partial-month proration ONLY when `prorationAuthorized === true`.
 * - Never invents late fees.
 */
export function generateRentSchedulePeriods(input: {
  leaseStartDate: string;
  leaseEndDate: string;
  monthlyRentInr: number;
  rentDueDay: number;
  prorationAuthorized: boolean;
}): GeneratedRentPeriod[] {
  if (!Number.isFinite(input.monthlyRentInr) || input.monthlyRentInr <= 0) {
    throw new RentalValidationError("monthlyRentInr must be greater than zero.");
  }
  if (!Number.isInteger(input.rentDueDay) || input.rentDueDay < 1 || input.rentDueDay > 28) {
    throw new RentalValidationError("rentDueDay must be an integer between 1 and 28.");
  }

  const start = parseYmd(input.leaseStartDate);
  const end = parseYmd(input.leaseEndDate);
  const startUtc = Date.UTC(start.y, start.m - 1, start.d);
  const endUtc = Date.UTC(end.y, end.m - 1, end.d);
  if (endUtc <= startUtc) {
    throw new RentalValidationError("leaseEndDate must be strictly after leaseStartDate.");
  }

  const periods: GeneratedRentPeriod[] = [];
  let curY = start.y;
  let curM = start.m;

  let safetyGuard = 0;
  while (safetyGuard < 120) {
    safetyGuard += 1;
    const totalDays = daysInMonth(curY, curM);
    const monthStartUtc = Date.UTC(curY, curM - 1, 1);
    const monthEndUtc = Date.UTC(curY, curM - 1, totalDays);

    if (monthStartUtc > endUtc) break;

    const effStartDay = monthStartUtc < startUtc ? start.d : 1;
    const effEndDay = monthEndUtc > endUtc ? end.d : totalDays;
    const coveredDays = effEndDay - effStartDay + 1;
    const isPartialMonth = coveredDays < totalDays;

    const expectedAmountInr =
      isPartialMonth && input.prorationAuthorized
        ? Math.round((input.monthlyRentInr * coveredDays) / totalDays)
        : Math.round(input.monthlyRentInr);

    const clampedDueDay = Math.min(totalDays, Math.max(effStartDay, input.rentDueDay));
    periods.push({
      periodKey: `${String(curY).padStart(4, "0")}-${String(curM).padStart(2, "0")}`,
      periodStartDate: formatYmd(curY, curM, effStartDay),
      periodEndDate: formatYmd(curY, curM, effEndDay),
      dueDate: formatYmd(curY, curM, clampedDueDay),
      isProrated: isPartialMonth && input.prorationAuthorized,
      expectedAmountInr,
    });

    if (curM === 12) {
      curY += 1;
      curM = 1;
    } else {
      curM += 1;
    }
  }

  return periods;
}

export interface LedgerEntryInputLike {
  entryId: string;
  scheduleItemId?: string | null;
  entryType: LedgerEntryType;
  amountInr: number;
  direction: "DEBIT" | "CREDIT";
  isDepositBucket: boolean;
  verificationSource: LedgerVerificationSource;
  providerPaymentId?: string | null;
  receiptNumber?: string | null;
}

export interface TenancyFinancialSummary {
  rent: {
    totalScheduledChargesInr: number;
    confirmedGatewayPaidInr: number;
    confirmedManualPaidInr: number;
    unverifiedTenantClaimedInr: number;
    waiversAndAdjustmentsInr: number;
    refundsInr: number;
    verifiedOutstandingRentInr: number;
    overpaymentCreditInr: number;
  };
  securityDeposit: {
    expectedDepositInr: number;
    actualReceivedDepositInr: number;
    approvedDeductionsInr: number;
    actualRefundedDepositInr: number;
    currentHeldBalanceInr: number;
    refundDueAfterDeductionsInr: number;
  };
}

/**
 * Phase 24 & 29 — Immutable Rent & Deposit Ledger Balance Calculator.
 * - Strictly separates Security Deposit obligations (`isDepositBucket === true`) from Rent Revenue!
 * - Unverified tenant payment claims (`MANUAL_TENANT_CLAIMED_UNVERIFIED`) are tracked separately
 *   and NEVER reduce verified outstanding rent until authorized confirmation!
 */
export function computeTenancyFinancialSummary(
  entries: readonly LedgerEntryInputLike[]
): TenancyFinancialSummary {
  let rentCharges = 0;
  let gatewayPaid = 0;
  let manualPaid = 0;
  let tenantClaimedUnverified = 0;
  let waiversAndAdj = 0;
  let rentRefunds = 0;

  let expectedDeposit = 0;
  let receivedDeposit = 0;
  let depositDeductions = 0;
  let refundedDeposit = 0;

  for (const e of entries) {
    const amt = Math.max(0, Math.round(e.amountInr));
    if (e.isDepositBucket) {
      if (e.entryType === "DEPOSIT_EXPECTED") expectedDeposit += amt;
      else if (e.entryType === "DEPOSIT_RECEIVED") receivedDeposit += amt;
      else if (e.entryType === "DEPOSIT_DEDUCTION_APPROVED") depositDeductions += amt;
      else if (e.entryType === "DEPOSIT_REFUNDED") refundedDeposit += amt;
      continue;
    }

    if (e.entryType === "RENT_CHARGE") {
      rentCharges += amt;
    } else if (
      e.entryType === "GATEWAY_PAYMENT_VERIFIED" &&
      e.verificationSource === "PAYMENT_GATEWAY_VERIFIED"
    ) {
      gatewayPaid += amt;
    } else if (e.entryType === "MANUAL_PAYMENT_RECORDED") {
      if (e.verificationSource === "MANUAL_OWNER_VERIFIED") {
        manualPaid += amt;
      } else {
        tenantClaimedUnverified += amt;
      }
    } else if (e.entryType === "WAIVER" || e.entryType === "AUTHORIZED_ADJUSTMENT") {
      if (e.direction === "CREDIT") waiversAndAdj += amt;
      else rentCharges += amt;
    } else if (e.entryType === "REFUND" || e.entryType === "REVERSAL") {
      rentRefunds += amt;
    }
  }

  const netVerifiedRentCredits = gatewayPaid + manualPaid + waiversAndAdj - rentRefunds;
  const rawBalance = rentCharges - netVerifiedRentCredits;
  const heldDeposit = Math.max(0, receivedDeposit - depositDeductions - refundedDeposit);

  return {
    rent: {
      totalScheduledChargesInr: rentCharges,
      confirmedGatewayPaidInr: gatewayPaid,
      confirmedManualPaidInr: manualPaid,
      unverifiedTenantClaimedInr: tenantClaimedUnverified,
      waiversAndAdjustmentsInr: waiversAndAdj,
      refundsInr: rentRefunds,
      verifiedOutstandingRentInr: Math.max(0, rawBalance),
      overpaymentCreditInr: Math.max(0, -rawBalance),
    },
    securityDeposit: {
      expectedDepositInr: expectedDeposit,
      actualReceivedDepositInr: receivedDeposit,
      approvedDeductionsInr: depositDeductions,
      actualRefundedDepositInr: refundedDeposit,
      currentHeldBalanceInr: heldDeposit,
      refundDueAfterDeductionsInr: heldDeposit,
    },
  };
}

export interface FinancialReconciliationIssue {
  code:
    | "DUPLICATE_PROVIDER_PAYMENT"
    | "MISSING_RECEIPT_ON_CONFIRMED_PAYMENT"
    | "RECEIPT_ON_UNVERIFIED_OR_CHARGE_ENTRY"
    | "UNALLOCATED_RENT_PAYMENT"
    | "OVERPAYMENT_DETECTED"
    | "DEPOSIT_REFUND_EXCEEDS_RECEIVED"
    | "OUTSTANDING_VERIFIED_RENT";
  severity: "INFO" | "WARNING" | "CRITICAL";
  entryId: string | null;
  detail: string;
}

/**
 * Phase 49 — Reviewable Financial Reconciliation Engine.
 * Detects mismatches without EVER inventing auto-correcting transactions!
 */
export function reconcileTenancyFinances(
  entries: readonly LedgerEntryInputLike[]
): {
  summary: TenancyFinancialSummary;
  isClean: boolean;
  issues: FinancialReconciliationIssue[];
} {
  const summary = computeTenancyFinancialSummary(entries);
  const issues: FinancialReconciliationIssue[] = [];
  const seenProviderPayments = new Set<string>();

  for (const e of entries) {
    if (e.providerPaymentId) {
      if (seenProviderPayments.has(e.providerPaymentId)) {
        issues.push({
          code: "DUPLICATE_PROVIDER_PAYMENT",
          severity: "CRITICAL",
          entryId: e.entryId,
          detail: `Duplicate providerPaymentId '${e.providerPaymentId}' detected in rent ledger.`,
        });
      }
      seenProviderPayments.add(e.providerPaymentId);
    }

    const isConfirmedRentPayment =
      !e.isDepositBucket &&
      ((e.entryType === "GATEWAY_PAYMENT_VERIFIED" &&
        e.verificationSource === "PAYMENT_GATEWAY_VERIFIED") ||
        (e.entryType === "MANUAL_PAYMENT_RECORDED" &&
          e.verificationSource === "MANUAL_OWNER_VERIFIED"));

    if (isConfirmedRentPayment && !e.receiptNumber) {
      issues.push({
        code: "MISSING_RECEIPT_ON_CONFIRMED_PAYMENT",
        severity: "WARNING",
        entryId: e.entryId,
        detail: "Confirmed payment entry has no receiptNumber issued.",
      });
    }

    if (
      e.receiptNumber &&
      (e.entryType === "RENT_CHARGE" ||
        e.verificationSource === "MANUAL_TENANT_CLAIMED_UNVERIFIED")
    ) {
      issues.push({
        code: "RECEIPT_ON_UNVERIFIED_OR_CHARGE_ENTRY",
        severity: "CRITICAL",
        entryId: e.entryId,
        detail: "A payment receipt number is attached to an unpaid charge or unverified claim.",
      });
    }

    if (isConfirmedRentPayment && !e.scheduleItemId) {
      issues.push({
        code: "UNALLOCATED_RENT_PAYMENT",
        severity: "WARNING",
        entryId: e.entryId,
        detail: "Confirmed rent payment is not allocated to a specific rent schedule period.",
      });
    }
  }

  if (summary.rent.overpaymentCreditInr > 0) {
    issues.push({
      code: "OVERPAYMENT_DETECTED",
      severity: "WARNING",
      entryId: null,
      detail: `Verified rent payments exceed scheduled charges by ₹${summary.rent.overpaymentCreditInr.toLocaleString("en-IN")}.`,
    });
  }

  if (
    summary.securityDeposit.actualRefundedDepositInr +
      summary.securityDeposit.approvedDeductionsInr >
    summary.securityDeposit.actualReceivedDepositInr
  ) {
    issues.push({
      code: "DEPOSIT_REFUND_EXCEEDS_RECEIVED",
      severity: "CRITICAL",
      entryId: null,
      detail: "Security deposit refund + deductions exceed actually received security deposit.",
    });
  }

  if (summary.rent.verifiedOutstandingRentInr > 0) {
    issues.push({
      code: "OUTSTANDING_VERIFIED_RENT",
      severity: "INFO",
      entryId: null,
      detail: `Outstanding verified rent balance: ₹${summary.rent.verifiedOutstandingRentInr.toLocaleString("en-IN")}.`,
    });
  }

  const hasCriticalOrWarning = issues.some(
    (i) => i.severity === "CRITICAL" || i.severity === "WARNING"
  );

  return {
    summary,
    isClean: !hasCriticalOrWarning,
    issues,
  };
}

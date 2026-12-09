import type {
  LoanApplicationStatus,
  LoanReferralStatus,
} from "@/models/HomeLoan";
import { HomeLoanConflictError } from "@/modules/home-loans/errors";

/**
 * Phase 20 — Explicit Loan Application & Referral State Machines
 *
 * Strictly prevents internal CRM users from fabricating lender underwriting
 * decisions ("APPROVED", "SANCTIONED", "DISBURSED"). Only factual referral &
 * partner-confirmed states are permitted!
 */

const APPLICATION_TRANSITIONS: Readonly<
  Record<LoanApplicationStatus, readonly LoanApplicationStatus[]>
> = {
  DRAFT: ["SUBMITTED", "CLOSED"],
  SUBMITTED: ["INTERNAL_REVIEW", "CLOSED"],
  INTERNAL_REVIEW: [
    "READY_FOR_PARTNER",
    "ADDITIONAL_INFORMATION_REQUIRED",
    "CLOSED",
  ],
  READY_FOR_PARTNER: ["REFERRED_TO_PARTNER", "INTERNAL_REVIEW", "CLOSED"],
  REFERRED_TO_PARTNER: [
    "PARTNER_ACKNOWLEDGED",
    "ADDITIONAL_INFORMATION_REQUIRED",
    "CLOSED",
  ],
  PARTNER_ACKNOWLEDGED: ["ADDITIONAL_INFORMATION_REQUIRED", "CLOSED"],
  ADDITIONAL_INFORMATION_REQUIRED: [
    "INTERNAL_REVIEW",
    "READY_FOR_PARTNER",
    "REFERRED_TO_PARTNER",
    "PARTNER_ACKNOWLEDGED",
    "CLOSED",
  ],
  CLOSED: [],
};

const APPLICATION_RANK: Readonly<Record<LoanApplicationStatus, number>> = {
  DRAFT: 10,
  SUBMITTED: 20,
  INTERNAL_REVIEW: 30,
  READY_FOR_PARTNER: 40,
  REFERRED_TO_PARTNER: 50,
  PARTNER_ACKNOWLEDGED: 60,
  ADDITIONAL_INFORMATION_REQUIRED: 65,
  CLOSED: 80,
};

export function canTransitionApplicationStatus(
  from: LoanApplicationStatus,
  to: LoanApplicationStatus
): boolean {
  if (from === to) return true;
  return APPLICATION_TRANSITIONS[from].includes(to);
}

export function assertValidApplicationTransition(
  from: LoanApplicationStatus,
  to: LoanApplicationStatus
): LoanApplicationStatus {
  if (!canTransitionApplicationStatus(from, to)) {
    throw new HomeLoanConflictError(
      `Invalid loan application transition from "${from}" to "${to}".`,
      "INVALID_APPLICATION_TRANSITION",
      { from, to }
    );
  }
  return to;
}

export function resolvePartnerCallbackStatusTransition(
  current: LoanApplicationStatus,
  reported: "ACKNOWLEDGED" | "ADDITIONAL_INFO_REQUESTED" | "CLOSED"
): {
  outcome: "TRANSITION" | "IGNORE_OUT_OF_ORDER" | "INVALID";
  targetStatus: LoanApplicationStatus;
} {
  const target: LoanApplicationStatus =
    reported === "ACKNOWLEDGED"
      ? "PARTNER_ACKNOWLEDGED"
      : reported === "ADDITIONAL_INFO_REQUESTED"
        ? "ADDITIONAL_INFORMATION_REQUIRED"
        : "CLOSED";

  if (current === target) {
    return { outcome: "IGNORE_OUT_OF_ORDER", targetStatus: current };
  }
  if (canTransitionApplicationStatus(current, target)) {
    return { outcome: "TRANSITION", targetStatus: target };
  }
  if (APPLICATION_RANK[current] > APPLICATION_RANK[target]) {
    return { outcome: "IGNORE_OUT_OF_ORDER", targetStatus: current };
  }
  return { outcome: "INVALID", targetStatus: current };
}

const REFERRAL_TRANSITIONS: Readonly<
  Record<LoanReferralStatus, readonly LoanReferralStatus[]>
> = {
  QUEUED: ["TRANSMITTED", "FAILED", "CANCELLED"],
  TRANSMITTED: ["ACKNOWLEDGED", "ADDITIONAL_INFO_REQUESTED", "FAILED", "CLOSED"],
  ACKNOWLEDGED: ["ADDITIONAL_INFO_REQUESTED", "CLOSED"],
  ADDITIONAL_INFO_REQUESTED: ["ACKNOWLEDGED", "CLOSED"],
  FAILED: ["QUEUED", "CANCELLED", "CLOSED"],
  CANCELLED: [],
  CLOSED: [],
};

export function canTransitionReferralStatus(
  from: LoanReferralStatus,
  to: LoanReferralStatus
): boolean {
  if (from === to) return true;
  return REFERRAL_TRANSITIONS[from].includes(to);
}

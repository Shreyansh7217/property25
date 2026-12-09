import type {
  CommercialSubscriptionStatus,
  PurchaseStatus,
  RefundStatus,
} from "@/models/Monetization";
import { BillingConflictError } from "@/modules/billing/errors";

/**
 * Phase 24 — Explicit, Deterministic Financial State Machines
 *
 * Ensures:
 * - AUTHORIZED != CAPTURED/PAID (never grants entitlements or issues paid invoice on AUTHORIZED alone).
 * - Out-of-order webhooks (e.g., `payment.authorized` arriving after `payment.captured`) never regress state.
 * - Zero arbitrary status strings scattered across the codebase.
 */

const PURCHASE_TRANSITIONS: Readonly<
  Record<PurchaseStatus, readonly PurchaseStatus[]>
> = {
  CREATED: ["PENDING_PAYMENT", "CANCELLED", "FAILED"],
  PENDING_PAYMENT: ["AUTHORIZED", "PAID", "FAILED", "CANCELLED"],
  AUTHORIZED: ["PAID", "FAILED", "CANCELLED", "DISPUTED"],
  PAID: ["PARTIALLY_REFUNDED", "REFUNDED", "DISPUTED"],
  FAILED: ["PENDING_PAYMENT"], // only if a fresh retry order is created explicitly
  CANCELLED: [],
  PARTIALLY_REFUNDED: ["REFUNDED", "DISPUTED"],
  REFUNDED: [],
  DISPUTED: ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"],
};

const PURCHASE_RANK: Readonly<Record<PurchaseStatus, number>> = {
  CREATED: 10,
  PENDING_PAYMENT: 20,
  AUTHORIZED: 30,
  FAILED: 35,
  CANCELLED: 35,
  PAID: 50,
  DISPUTED: 60,
  PARTIALLY_REFUNDED: 70,
  REFUNDED: 80,
};

export function canTransitionPurchaseStatus(
  from: PurchaseStatus,
  to: PurchaseStatus
): boolean {
  if (from === to) return true;
  return PURCHASE_TRANSITIONS[from].includes(to);
}

/**
 * Resolves a purchase transition safely under out-of-order webhook deliveries.
 */
export function resolvePurchaseTransition(
  current: PurchaseStatus,
  target: PurchaseStatus
): {
  outcome: "TRANSITION" | "NOOP_SAME" | "IGNORE_OUT_OF_ORDER" | "INVALID";
  nextStatus: PurchaseStatus;
} {
  if (current === target) {
    return { outcome: "NOOP_SAME", nextStatus: current };
  }

  if (canTransitionPurchaseStatus(current, target)) {
    return { outcome: "TRANSITION", nextStatus: target };
  }

  // Out-of-order lower-rank webhook (e.g., AUTHORIZED or FAILED arriving after PAID/REFUNDED)
  if (PURCHASE_RANK[current] > PURCHASE_RANK[target]) {
    return { outcome: "IGNORE_OUT_OF_ORDER", nextStatus: current };
  }

  return { outcome: "INVALID", nextStatus: current };
}

export function assertValidPurchaseTransition(
  current: PurchaseStatus,
  target: PurchaseStatus
): PurchaseStatus {
  const res = resolvePurchaseTransition(current, target);
  if (res.outcome === "INVALID") {
    throw new BillingConflictError(
      `Invalid payment state transition from "${current}" to "${target}".`,
      "INVALID_PAYMENT_STATE_TRANSITION",
      { current, target }
    );
  }
  return res.nextStatus;
}

/**
 * Maps internal PurchaseStatus to existing Prisma `PaymentStatus` enum
 * (`INITIATED | AUTHORIZED | CAPTURED | FAILED | REFUNDED`).
 */
export function mapPurchaseStatusToPaymentRecordStatus(
  status: PurchaseStatus
): "INITIATED" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "REFUNDED" {
  switch (status) {
    case "CREATED":
    case "PENDING_PAYMENT":
      return "INITIATED";
    case "AUTHORIZED":
      return "AUTHORIZED";
    case "PAID":
    case "DISPUTED":
      return "CAPTURED";
    case "REFUNDED":
    case "PARTIALLY_REFUNDED":
      return "REFUNDED";
    case "FAILED":
    case "CANCELLED":
    default:
      return "FAILED";
  }
}

export function isQualifyingPaidStatus(status: PurchaseStatus): boolean {
  return status === "PAID";
}

const SUBSCRIPTION_TRANSITIONS: Readonly<
  Record<CommercialSubscriptionStatus, readonly CommercialSubscriptionStatus[]>
> = {
  PENDING: ["ACTIVE", "TRIALING", "CANCELLED", "EXPIRED"],
  TRIALING: ["ACTIVE", "PAST_DUE", "CANCELLED", "EXPIRED"],
  ACTIVE: ["ACTIVE", "PAST_DUE", "CANCELLED", "EXPIRED"],
  PAST_DUE: ["ACTIVE", "CANCELLED", "EXPIRED"],
  CANCELLED: ["EXPIRED"],
  EXPIRED: [],
};

export function canTransitionSubscriptionStatus(
  from: CommercialSubscriptionStatus,
  to: CommercialSubscriptionStatus
): boolean {
  if (from === to) return true;
  return SUBSCRIPTION_TRANSITIONS[from].includes(to);
}

export function assertValidSubscriptionTransition(
  from: CommercialSubscriptionStatus,
  to: CommercialSubscriptionStatus
): CommercialSubscriptionStatus {
  if (!canTransitionSubscriptionStatus(from, to)) {
    throw new BillingConflictError(
      `Invalid subscription transition from "${from}" to "${to}".`,
      "INVALID_SUBSCRIPTION_TRANSITION",
      { from, to }
    );
  }
  return to;
}

export function mapCommercialSubStatusToPrismaStatus(
  status: CommercialSubscriptionStatus
): "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED" | "EXPIRED" {
  switch (status) {
    case "PENDING":
    case "TRIALING":
      return "TRIALING";
    case "ACTIVE":
      return "ACTIVE";
    case "PAST_DUE":
      return "PAST_DUE";
    case "CANCELLED":
      return "CANCELLED";
    case "EXPIRED":
      return "EXPIRED";
  }
}

const REFUND_TRANSITIONS: Readonly<Record<RefundStatus, readonly RefundStatus[]>> = {
  REQUESTED: ["APPROVED_PENDING_PROVIDER", "REJECTED"],
  APPROVED_PENDING_PROVIDER: ["PROVIDER_SUBMITTED", "PROCESSED", "FAILED", "REJECTED"],
  PROVIDER_SUBMITTED: ["PROCESSED", "FAILED"],
  PROCESSED: [],
  FAILED: ["APPROVED_PENDING_PROVIDER"],
  REJECTED: [],
};

export function canTransitionRefundStatus(
  from: RefundStatus,
  to: RefundStatus
): boolean {
  if (from === to) return true;
  return REFUND_TRANSITIONS[from].includes(to);
}

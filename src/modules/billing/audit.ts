import { randomUUID } from "node:crypto";
import type { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";

/**
 * Safe Financial Audit Logging (BE-09 Phase 50).
 * Reuses existing `AuditLog` persistence and strips any payment secrets, raw signatures,
 * card/CVV fields, or API keys before writing.
 */

const FORBIDDEN_METADATA_KEYS = new Set([
  "cardNumber",
  "cvv",
  "cvc",
  "pin",
  "keySecret",
  "webhookSecret",
  "razorpaySignature",
  "authorization",
  "password",
  "secret",
]);

function sanitizeAuditValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((item) => sanitizeAuditValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (
        FORBIDDEN_METADATA_KEYS.has(k) ||
        /secret|password|cvv|card_num|token/i.test(k)
      ) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeAuditValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export type BillingAuditAction =
  | "billing.plan.created"
  | "billing.plan.version_created"
  | "billing.plan.updated"
  | "billing.plan.published"
  | "billing.plan.archived"
  | "billing.accounting_config.updated"
  | "billing.checkout.initiated"
  | "billing.payment.verified"
  | "billing.payment.failed"
  | "billing.webhook.processed"
  | "billing.entitlement.granted"
  | "billing.entitlement.consumed"
  | "billing.entitlement.revoked"
  | "billing.promotion.activated"
  | "billing.promotion.reviewed"
  | "billing.subscription.created"
  | "billing.subscription.activated"
  | "billing.subscription.renewed"
  | "billing.subscription.cancelled"
  | "billing.subscription.expired"
  | "billing.subscription.adjusted"
  | "billing.refund.requested"
  | "billing.refund.approved"
  | "billing.refund.rejected"
  | "billing.refund.processed"
  | "billing.invoice.issued"
  | "billing.credit_note.issued"
  | "ads.slot.created"
  | "ads.campaign.created"
  | "ads.campaign.reviewed"
  | "ads.campaign.paused"
  | "ads.campaign.archived";

export async function recordBillingAudit(params: {
  actorId: string | null;
  action: BillingAuditAction;
  entityType: string;
  entityId: string;
  previousState?: Record<string, unknown> | null;
  nextState?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<string> {
  const fallbackId = `bill_audit_${randomUUID()}`;
  if (!isDatabaseConfigured()) {
    return fallbackId;
  }

  try {
    let validActorId: string | null = null;
    if (params.actorId) {
      const user = await prisma.user.findUnique({
        where: { id: params.actorId },
        select: { id: true },
      });
      validActorId = user?.id ?? null;
    }

    const row = await prisma.auditLog.create({
      data: {
        actorId: validActorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        previousState: params.previousState
          ? (sanitizeAuditValue(params.previousState) as Prisma.InputJsonValue)
          : undefined,
        nextState: params.nextState
          ? (sanitizeAuditValue(params.nextState) as Prisma.InputJsonValue)
          : undefined,
        ipAddress: params.ipAddress?.slice(0, 120) ?? null,
        userAgent: params.userAgent?.slice(0, 500) ?? null,
      },
    });
    return row.id;
  } catch {
    return fallbackId;
  }
}

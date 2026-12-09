import { randomUUID } from "node:crypto";
import type { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";

/**
 * Privacy-Safe Home Loan Audit Logger (BE-10 Phase 33 & 42).
 * Reuses existing `AuditLog` persistence and strips sensitive personal/financial
 * fields (income, obligations, phone, email, tokens, signatures, government IDs).
 */

function sanitizeLoanAuditPayload(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => sanitizeLoanAuditPayload(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (
        /income|obligation|phone|email|aadhaar|pan|password|secret|token|signature|contactInfo/i.test(
          k
        )
      ) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeLoanAuditPayload(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export type HomeLoanAuditAction =
  | "home_loans.partner.created"
  | "home_loans.partner.updated"
  | "home_loans.product.created"
  | "home_loans.product.updated"
  | "home_loans.product.published"
  | "home_loans.application.submitted"
  | "home_loans.application.updated"
  | "home_loans.application.consent_withdrawn"
  | "home_loans.referral.created"
  | "home_loans.partner_callback.processed";

export async function recordHomeLoanAudit(params: {
  actorId: string | null;
  action: HomeLoanAuditAction;
  entityType: string;
  entityId: string;
  previousState?: Record<string, unknown> | null;
  nextState?: Record<string, unknown> | null;
}): Promise<string> {
  const fallbackId = `hl_audit_${randomUUID()}`;
  if (!isDatabaseConfigured()) return fallbackId;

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
          ? (sanitizeLoanAuditPayload(params.previousState) as Prisma.InputJsonValue)
          : undefined,
        nextState: params.nextState
          ? (sanitizeLoanAuditPayload(params.nextState) as Prisma.InputJsonValue)
          : undefined,
      },
    });
    return row.id;
  } catch {
    return fallbackId;
  }
}

import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";

/**
 * Preserved existing helper for active organization subscription lookup.
 */
export async function getActiveOrganizationSubscription(
  actor: AuthorizationActor,
  organizationId: string
) {
  assertPermission(actor, "organization:manage_billing", organizationId);

  return prisma.subscription.findFirst({
    where: {
      organizationId,
      status: "ACTIVE",
      endsAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      endsAt: "desc",
    },
  });
}

export * from "@/modules/billing/errors";
export * from "@/modules/billing/rollout-gate";
export * from "@/modules/billing/state-machine";
export * from "@/modules/billing/razorpay-adapter";
export * from "@/modules/billing/tax-and-invoice";
export * from "@/modules/billing/plan-service";
export * from "@/modules/billing/entitlement-and-quota";
export * from "@/modules/billing/checkout-and-subscription";

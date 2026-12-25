import type { AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import {
  OwnerListingPlanBanner,
  type OwnerListingPlanBannerProps,
} from "@/components/owner/owner-listing-plan-banner";
import { ownerEntitlementState } from "@/modules/listing-payments/owner-entitlement";

export { OwnerListingPlanBanner, type OwnerListingPlanBannerProps };

export async function OwnerEntitlementPanel({
  actor,
}: {
  actor: AuthorizationActor;
}) {
  if (!actor.roles.includes("OWNER")) {
    return null;
  }

  let entitlement: Awaited<ReturnType<typeof ownerEntitlementState>> = null;
  try {
    entitlement = await ownerEntitlementState(actor);
  } catch {
    return null;
  }

  const current = entitlement?.currentPropertyId
    ? await prisma.property.findUnique({
        where: { id: entitlement.currentPropertyId },
        select: { id: true, title: true, status: true, expiresAt: true },
      })
    : null;

  const status: OwnerListingPlanBannerProps["status"] =
    entitlement?.status === "ALLOCATED"
      ? "ALLOCATED"
      : entitlement?.status === "AVAILABLE"
        ? "AVAILABLE"
        : entitlement?.status === "REVOKED"
          ? "REVOKED"
          : "UNPAID";

  return (
    <OwnerListingPlanBanner
      status={status}
      currentProperty={
        current
          ? {
              id: current.id,
              title: current.title,
              status: current.status,
              expiresAt: current.expiresAt?.toISOString() ?? null,
            }
          : null
      }
    />
  );
}

import { requireOwner } from "@/app/dashboard/owner/access";
import { assertRole } from "@/lib/auth/session";
import { requireListingCustomer } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { ListingCheckout } from "@/components/broker/listing-checkout";
import {
  getListingBatch,
  getListingPricing,
} from "@/modules/listing-payments/service";
import { listManagedProperties } from "@/modules/properties/posting-service";
import { prisma } from "@/lib/db/client";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string; renew?: string }>;
}) {
  const actor = await requireOwner("/dashboard/owner/listing-checkout");
  assertRole(actor,["OWNER"]);
  await requireListingCustomer(actor);
  const { batch, renew } = await searchParams;
  const resumedBatch = batch ? await getListingBatch(actor,batch) : null;
  const isRenewal = Boolean(renew || resumedBatch?.purchaseKind === "RENEWAL");
  const [pricing, initialBatch, candidates, user] = await Promise.all([
    getListingPricing("OWNER"),
    Promise.resolve(resumedBatch),
    listManagedProperties(actor, {
      statuses: isRenewal ? ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED", "REJECTED", "CHANGES_REQUESTED", "DRAFT"] : ["DRAFT", "REJECTED", "CHANGES_REQUESTED"],
      ...(renew ? {ids:[renew]} : {}),
      pageSize: 20,
    }),
    prisma.user.findUnique({
      where: { id: actor.userId! },
      select: { fullName: true, email: true },
    }),
  ]);
  return (
    <ListingCheckout workspace="owner" availableEntitlement={false}
      initialBatch={JSON.parse(JSON.stringify(initialBatch))}
      candidates={candidates.items}
      unitAmountPaise={pricing.unitAmountPaise}
      maxProperties={pricing.maxProperties}
      broker={{ name: user?.fullName ?? "", email: user?.email ?? "" }}
      resumeBatchId={batch}
      renewalPropertyId={renew}
    />
  );
}

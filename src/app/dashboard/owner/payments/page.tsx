import type { Metadata } from "next";
import { requireOwner } from "@/app/dashboard/owner/access";
import { assertRole } from "@/lib/auth/session";
import {
  listingPaymentHistory,
  requireListingCustomer,
} from "@/modules/listing-payments/service";
import { listManagedProperties } from "@/modules/properties/posting-service";
import { ListingPaymentHistory } from "@/components/broker/listing-payment-history";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listing Plan & Payments | Owner Workspace | Property25",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const actor = await requireOwner("/dashboard/owner/payments");
  assertRole(actor, ["OWNER"]);
  await requireListingCustomer(actor);
  const [history, managed] = await Promise.all([
    listingPaymentHistory(actor),
    listManagedProperties(actor, {
      statuses: ["ACTIVE", "PAUSED", "EXPIRED"],
      pageSize: 20,
    }),
  ]);
  const expiringProperties = managed.items.map((item) => ({
    id: item.id,
    title: item.title,
    locality: item.locality,
    city: item.city,
    status: item.status,
    expiresAt: item.expiresAt ?? null,
  }));

  return (
    <ListingPaymentHistory
      workspace="owner"
      initial={JSON.parse(JSON.stringify(history))}
      expiringProperties={expiringProperties}
    />
  );
}

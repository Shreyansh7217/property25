import { requireOwner } from "@/app/dashboard/owner/access";
import { assertRole } from "@/lib/auth/session";
import { requireListingCustomer } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import { getListingPayment } from "@/modules/listing-payments/service";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireOwner("/dashboard/owner/payments");
  assertRole(actor,["OWNER"]);
  await requireListingCustomer(actor);
  const { id } = await params;
  return (
    <ListingPaymentDetail workspace="owner"
      initialOrder={JSON.parse(
        JSON.stringify(await getListingPayment(actor, id)),
      )}
    />
  );
}

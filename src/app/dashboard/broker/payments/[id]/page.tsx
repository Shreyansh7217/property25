import { getCurrentActor } from "@/lib/auth/session";
import { requireListingBroker } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import { getListingPayment } from "@/modules/listing-payments/service";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getCurrentActor();
  await requireListingBroker(actor);
  const { id } = await params;
  return (
    <ListingPaymentDetail
      initialOrder={JSON.parse(
        JSON.stringify(await getListingPayment(actor, id)),
      )}
    />
  );
}

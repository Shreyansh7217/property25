import { redirect } from "next/navigation";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getListingPayment,
  requireListingBroker,
} from "@/modules/listing-payments/service";

export const dynamic = "force-dynamic";

export default async function BrokerPaymentFailedPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const actor = await getCurrentActor();
  await requireListingBroker(actor);
  const { order } = await searchParams;
  if (!order) redirect("/dashboard/broker/payments");
  return (
    <ListingPaymentDetail
      viewContext="failed"
      initialOrder={JSON.parse(
        JSON.stringify(await getListingPayment(actor, order))
      )}
    />
  );
}

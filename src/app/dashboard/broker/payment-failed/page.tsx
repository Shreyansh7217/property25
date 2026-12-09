import { getCurrentActor } from "@/lib/auth/session";
import { requireListingBroker } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import { getListingPayment } from "@/modules/listing-payments/service";
export default async function Page({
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
      initialOrder={JSON.parse(
        JSON.stringify(await getListingPayment(actor, order)),
      )}
    />
  );
}

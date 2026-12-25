import { redirect } from "next/navigation";
import { ListingPaymentDetail } from "@/components/broker/listing-payment-detail";
import { getCurrentActor } from "@/lib/auth/session";
import {
  getListingPayment,
  requireListingBroker,
} from "@/modules/listing-payments/service";

export const dynamic = "force-dynamic";

export default async function BrokerPaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const actor = await getCurrentActor();
  await requireListingBroker(actor);
  const { order } = await searchParams;
  if (!order) redirect("/dashboard/broker/payments");
  const payment = await getListingPayment(actor, order);
  if (payment.status !== "CAPTURED") {
    redirect(`/dashboard/broker/payments/${order}`);
  }
  return (
    <ListingPaymentDetail
      viewContext="success"
      initialOrder={JSON.parse(JSON.stringify(payment))}
    />
  );
}

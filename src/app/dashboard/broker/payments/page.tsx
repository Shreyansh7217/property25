import { getCurrentActor } from "@/lib/auth/session";
import { requireListingBroker } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { ListingPaymentHistory } from "@/components/broker/listing-payment-history";
import { listingPaymentHistory } from "@/modules/listing-payments/service";
export default async function Page() {
  const actor = await getCurrentActor();
  await requireListingBroker(actor);
  return (
    <ListingPaymentHistory
      initial={JSON.parse(JSON.stringify(await listingPaymentHistory(actor)))}
    />
  );
}

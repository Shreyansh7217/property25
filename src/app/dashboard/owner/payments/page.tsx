import { assertRole, getCurrentActor } from "@/lib/auth/session";
import { requireListingCustomer } from "@/modules/listing-payments/service";
export const dynamic = "force-dynamic";
import { ListingPaymentHistory } from "@/components/broker/listing-payment-history";
import { listingPaymentHistory } from "@/modules/listing-payments/service";
export default async function Page() {
  const actor = await getCurrentActor();
  assertRole(actor,["OWNER"]);
  await requireListingCustomer(actor);
  return (
    <ListingPaymentHistory workspace="owner"
      initial={JSON.parse(JSON.stringify(await listingPaymentHistory(actor)))}
    />
  );
}

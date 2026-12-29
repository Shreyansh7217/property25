import { BrokerRenewalsPanel } from "@/components/broker/broker-renewals-panel";
import { ListingPaymentHistory } from "@/components/broker/listing-payment-history";
import { getCurrentActor } from "@/lib/auth/session";
import { listBrokerExpiringListings } from "@/modules/broker/service";
import { listingPaymentHistory, requireListingBroker } from "@/modules/listing-payments/service";

export const dynamic = "force-dynamic";

export default async function Page() {
  const actor = await getCurrentActor();
  await requireListingBroker(actor);
  const [history, expiring] = await Promise.all([
    listingPaymentHistory(actor),
    // Renewals are an extra on this page. If they cannot be read, the payments must still open.
    listBrokerExpiringListings(actor, 30).catch(() => null),
  ]);
  return (
    <ListingPaymentHistory
      initial={JSON.parse(JSON.stringify(history))}
      renewalPanel={expiring ? <BrokerRenewalsPanel listings={expiring} /> : null}
    />
  );
}

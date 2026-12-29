import { BrokerListingsWorkspace } from "@/components/broker/broker-listings-workspace";
import { brokerInventory } from "@/modules/listing-payments/inventory";
import { getCurrentActor } from "@/lib/auth/session";
export const dynamic = "force-dynamic";
export default async function Page() {
  return (
    <BrokerListingsWorkspace
      heading="Pending Approvals"
      description="Listings that Property25 is checking now. They go live after approval."
      defaultStatus="PENDING_APPROVAL"
      initial={await brokerInventory(
        await getCurrentActor(),
        new URLSearchParams({ status: "PENDING_APPROVAL" }),
      )}
    />
  );
}

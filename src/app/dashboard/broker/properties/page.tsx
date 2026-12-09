import { getCurrentActor } from "@/lib/auth/session";
import { BrokerListingsWorkspace } from "@/components/broker/broker-listings-workspace";
import { brokerInventory } from "@/modules/listing-payments/inventory";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const actor = await getCurrentActor();
  const query = await searchParams;
  return (
    <BrokerListingsWorkspace
      initial={await brokerInventory(
        actor,
        new URLSearchParams(query.status ? { status: query.status } : {}),
      )}
    />
  );
}

import { BrokerListingsWorkspace } from "@/components/broker/broker-listings-workspace";
import { getCurrentActor } from "@/lib/auth/session";
import { brokerInventory } from "@/modules/listing-payments/inventory";

export const dynamic = "force-dynamic";

const KEPT_PARAMS = ["status", "q", "sort", "page"] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [actor, query] = await Promise.all([getCurrentActor(), searchParams]);
  const filters = new URLSearchParams();
  for (const key of KEPT_PARAMS) {
    const value = query[key];
    if (typeof value !== "string" || !value) continue;
    if (key === "page" && !/^[1-9]\d{0,3}$/.test(value)) continue;
    filters.set(key, value.slice(0, 120));
  }
  return (
    <BrokerListingsWorkspace
      key={filters.toString()}
      initial={await brokerInventory(actor, filters)}
    />
  );
}

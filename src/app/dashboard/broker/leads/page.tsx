import { renderBrokerCrmWorkspace } from "@/app/dashboard/broker/_crm/crm-workspace";

export const dynamic = "force-dynamic";

export default async function BrokerLeadsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  return renderBrokerCrmWorkspace({
    tab: "pipeline",
    path: "/dashboard/broker/leads",
    searchParams: await searchParams,
  });
}

import { renderBrokerCrmWorkspace } from "@/app/dashboard/broker/_crm/crm-workspace";

export const dynamic = "force-dynamic";

export default async function BrokerSiteVisitsPage() {
  return renderBrokerCrmWorkspace({ tab: "visits", path: "/dashboard/broker/site-visits" });
}

import { renderBrokerCrmWorkspace } from "@/app/dashboard/broker/_crm/crm-workspace";

export const dynamic = "force-dynamic";

export default async function BrokerFollowUpsPage() {
  return renderBrokerCrmWorkspace({ tab: "followups", path: "/dashboard/broker/follow-ups" });
}

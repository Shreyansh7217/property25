import { renderBrokerCrmWorkspace } from "@/app/dashboard/broker/_crm/crm-workspace";

export const dynamic = "force-dynamic";

export default async function BrokerCalendarPage() {
  return renderBrokerCrmWorkspace({ tab: "calendar", path: "/dashboard/broker/calendar" });
}

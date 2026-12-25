import { redirect } from "next/navigation";
import { BrokerNotificationsConsole } from "@/components/broker/broker-notifications-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { requireVerifiedBrokerOrOnboardingUser } from "@/modules/agency/service";
import { listUserNotifications } from "@/modules/notifications/service";

export const dynamic = "force-dynamic";

export default async function BrokerNotificationsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fnotifications");
  }

  try {
    await requireVerifiedBrokerOrOnboardingUser(actor);
    const initialData = await listUserNotifications(actor, {
      page: 1,
      pageSize: 25,
    });
    return <BrokerNotificationsConsole initialData={initialData} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

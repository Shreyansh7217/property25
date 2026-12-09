import { redirect } from "next/navigation";
import { NotificationCenterWorkspace } from "@/components/notifications/notification-center-workspace";
import { getCachedCurrentActor } from "@/lib/auth/session";
import {
  getNotificationsCmsConfig,
  listUserNotifications,
} from "@/modules/notifications/service";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationsPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated) {
    redirect("/login?redirectTo=%2Fdashboard%2Fnotifications");
  }

  const [initialData, cmsConfig] = await Promise.all([
    listUserNotifications(actor, { filter: "ALL", page: 1, pageSize: 20 }),
    getNotificationsCmsConfig(),
  ]);

  return (
    <NotificationCenterWorkspace
      initialData={initialData}
      cmsConfig={cmsConfig}
    />
  );
}

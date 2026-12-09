import { redirect } from "next/navigation";
import { NotificationPreferencesConsole } from "@/components/notifications/notification-preferences-console";
import { getCachedCurrentActor } from "@/lib/auth/session";
import {
  getNotificationsCmsConfig,
  getUserNotificationPreferences,
} from "@/modules/notifications/service";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationPreferencesPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated) {
    redirect("/login?redirectTo=%2Fdashboard%2Fsettings%2Fnotifications");
  }

  const [preferences, cmsConfig] = await Promise.all([
    getUserNotificationPreferences(actor),
    getNotificationsCmsConfig(),
  ]);

  return (
    <NotificationPreferencesConsole
      initialPreferences={preferences}
      cmsConfig={cmsConfig}
    />
  );
}

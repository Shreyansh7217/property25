import { redirect } from "next/navigation";
import { NotificationPreferencesConsole } from "@/components/notifications/notification-preferences-console";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { getNotificationProvidersHealth } from "@/modules/notifications/providers";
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

  const role = actor.activeRole;
  const providers = getNotificationProvidersHealth();
  return (
    <NotificationPreferencesConsole
      workspace={role === "BUYER" || role === "TENANT" ? "BUYER" : role === "OWNER" ? "OWNER" : undefined}
      phoneChannels={{
        sms: providers.sms.status === "CONFIGURED",
        whatsapp: providers.whatsapp.status === "CONFIGURED",
      }}
      initialPreferences={preferences}
      cmsConfig={cmsConfig}
    />
  );
}

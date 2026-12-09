import { redirect } from "next/navigation";
import { BrokerSettingsConsole } from "@/components/broker/broker-settings-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBrokerProfileAndSettings } from "@/modules/broker/service";
import { getPublishedBrokerDashboardCmsConfig } from "@/modules/cms/service";

export const dynamic = "force-dynamic";

export default async function BrokerSettingsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbroker%2Fsettings");
  }

  try {
    const [profile, cms] = await Promise.all([
      getBrokerProfileAndSettings(actor),
      getPublishedBrokerDashboardCmsConfig(),
    ]);

    return (
      <BrokerSettingsConsole
        initialSettings={{
          emailEnquiries: profile.notificationPreferences.emailEnquiries,
          emailSavedSearches:
            profile.notificationPreferences.emailSavedSearches,
          productUpdates: profile.notificationPreferences.productUpdates,
          securityAlerts: profile.notificationPreferences.securityAlerts,
          publicContactPreference: profile.publicContactPreference,
          showPublicProfile: profile.showPublicProfile,
        }}
        settingsGuidance={cms.config.settingsGuidance}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

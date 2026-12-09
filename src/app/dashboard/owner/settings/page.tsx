import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerSettingsConsole } from "@/components/owner/owner-settings-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerProfileAndSettings } from "@/modules/owner/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Settings | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerSettingsPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fsettings");
  }

  try {
    const data = await getOwnerProfileAndSettings(actor);
    return (
      <OwnerSettingsConsole
        initialSettings={{
          ...data.notificationPreferences,
          publicContactPreference: data.publicContactPreference,
          showPublicProfile: data.showPublicProfile,
        }}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

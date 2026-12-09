import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerNotificationsConsole } from "@/components/owner/owner-notifications-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listUserNotifications } from "@/modules/notifications/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications | Owner Dashboard | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerNotificationsPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fnotifications");
  }

  try {
    const initialData = await listUserNotifications(actor, { page: 1, pageSize: 25 });
    return <OwnerNotificationsConsole initialData={initialData} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerOverviewView } from "@/components/owner/owner-overview-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerDashboardOverview } from "@/modules/owner/service";
import { getOwnerWorkspaceState } from "@/modules/owner/workspace-state";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

export default async function OwnerDashboardPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner");
  }

  try {
    const [overview, workspace] = await Promise.all([
      getOwnerDashboardOverview(actor),
      actor.roles.includes("OWNER") ? getOwnerWorkspaceState(actor) : null,
    ]);
    return <OwnerOverviewView initialOverview={overview} workspace={workspace} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

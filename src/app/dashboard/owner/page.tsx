import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerEntitlementPanel } from "@/components/owner/owner-entitlement-panel";
import { OwnerOverviewView } from "@/components/owner/owner-overview-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerDashboardOverview } from "@/modules/owner/service";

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
    const overview = await getOwnerDashboardOverview(actor);
    return (
      <OwnerOverviewView
        initialOverview={overview}
        planBanner={<OwnerEntitlementPanel actor={actor} />}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuilderOverviewView } from "@/components/builder/builder-overview-view";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBuilderDashboardOverview } from "@/modules/builder/service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Builder & Developer Portal | property25",
  robots: { index: false, follow: false },
};

export default async function BuilderDashboardPage() {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuilder");
  }

  try {
    const overview = await getBuilderDashboardOverview(actor);
    return <BuilderOverviewView initialOverview={overview} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

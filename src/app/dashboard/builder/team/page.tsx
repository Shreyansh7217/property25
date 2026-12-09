import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuilderTeamConsole } from "@/components/builder/builder-team-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listBuilderTeamAndInvitations } from "@/modules/builder/service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Team — Builder Portal | property25",
  robots: { index: false, follow: false },
};

export default async function BuilderTeamPage() {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuilder%2Fteam");
  }

  try {
    const initialData = await listBuilderTeamAndInvitations(actor);
    return <BuilderTeamConsole initialData={initialData} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/builder");
    }
    throw error;
  }
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuilderLeadsConsole } from "@/components/builder/builder-leads-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { listBuilderProjectLeads } from "@/modules/builder/service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Project Leads — Builder Portal | property25",
  robots: { index: false, follow: false },
};

export default async function BuilderLeadsPage() {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuilder%2Fleads");
  }

  try {
    const initialData = await listBuilderProjectLeads(actor, { page: 1, pageSize: 20 });
    return <BuilderLeadsConsole initialData={initialData} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/builder");
    }
    throw error;
  }
}

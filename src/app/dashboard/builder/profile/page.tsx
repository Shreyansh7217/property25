import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuilderProfileConsole } from "@/components/builder/builder-profile-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getBuilderProfileAndOrganization } from "@/modules/builder/service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Profile — Builder Portal | property25",
  robots: { index: false, follow: false },
};

export default async function BuilderProfilePage() {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuilder%2Fprofile");
  }

  try {
    const initialData = await getBuilderProfileAndOrganization(actor);
    return <BuilderProfileConsole initialData={initialData} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

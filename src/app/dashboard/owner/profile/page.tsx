import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerProfileEditor } from "@/components/owner/owner-profile-editor";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerProfileAndSettings } from "@/modules/owner/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Profile | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerProfilePage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fprofile");
  }

  try {
    const profile = await getOwnerProfileAndSettings(actor);
    return <OwnerProfileEditor initialProfile={profile} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

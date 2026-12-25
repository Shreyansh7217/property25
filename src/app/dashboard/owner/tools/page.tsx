import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerToolsHub } from "@/components/owner/owner-tools-hub";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listManagedProperties } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Tools | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

export default async function OwnerToolsPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }

  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Ftools");
  }

  try {
    const inventory = await listManagedProperties(actor, { page: 1, pageSize: 25 });
    return <OwnerToolsHub properties={inventory.items} />;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

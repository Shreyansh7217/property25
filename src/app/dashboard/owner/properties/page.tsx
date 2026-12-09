import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SellerPropertiesManager } from "@/components/dashboard/seller-properties-manager";
import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listManagedProperties } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Properties | Owner Dashboard | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerPropertiesPage() {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fproperties");
  }

  const account = await getOwnAccount(actor);
  if (
    !actor.roles.includes("OWNER") &&
    !actor.roles.includes("SUPER_ADMIN") &&
    account.profile?.accountType !== "OWNER"
  ) {
    redirect("/dashboard");
  }

  const initialData = await listManagedProperties(actor);

  return (
    <SellerPropertiesManager
      role="OWNER"
      initialData={initialData}
      isVerificationPending={!actor.roles.includes("OWNER") && !actor.roles.includes("SUPER_ADMIN")}
    />
  );
}

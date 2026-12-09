import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { RentalManagementWorkspace } from "@/components/rentals/rental-management-workspace";
import { listAuthorizedTenancies } from "@/modules/rentals/rental-service";
import { isRentalManagementModuleEnabled } from "@/modules/rentals/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tenant Rental Portal | property25",
  robots: { index: false, follow: false },
};

export default async function TenantRentalsPage() {
  if (!isRentalManagementModuleEnabled()) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Ftenant%2Frentals");
  }

  const tenancies = await listAuthorizedTenancies(actor);
  return (
    <RentalManagementWorkspace
      roleMode="tenant"
      initialTenancies={JSON.parse(JSON.stringify(tenancies))}
    />
  );
}

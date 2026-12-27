import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tenant Dashboard | property25",
  robots: { index: false, follow: false },
};

export default async function TenantDashboardPage() {
  if (!(await isFeatureEnabledServer("tenant_dashboard"))) {
    notFound();
  }
  // Buyers and tenants share one dashboard.
  const { activeRole } = await getCachedCurrentActor();
  if (activeRole === "BUYER" || activeRole === "TENANT") redirect("/dashboard/buyer");
  return <RoleDashboard role="TENANT" />;
}

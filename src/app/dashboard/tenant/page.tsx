import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";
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
  return <RoleDashboard role="TENANT" />;
}

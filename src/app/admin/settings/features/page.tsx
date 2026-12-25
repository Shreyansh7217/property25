import type { Metadata } from "next";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { FeatureManagementConsole } from "@/components/admin/feature-management-console";
import { AdminGovernanceSubnav } from "@/components/admin/security-governance-primitives";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { getFeatureManagementOverview } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Feature Management | property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminFeatureManagementPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Feature Management" />;
    }
    throw error;
  }

  const initialOverview = await getFeatureManagementOverview(actor);

  return (
    <AdminShell
      title="Feature Management"
      eyebrow="Release & Module Governance"
      description="Control which property25 platform modules are active, locked, or ready to enable for the current release. Protected core modules cannot be locked, and in-development modules cannot be force-enabled."
    >
      <div className="space-y-5">
        <AdminGovernanceSubnav active="features" />
        <FeatureManagementConsole initialOverview={initialOverview} />
      </div>
    </AdminShell>
  );
}


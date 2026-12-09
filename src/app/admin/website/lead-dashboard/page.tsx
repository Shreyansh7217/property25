import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { CrmCmsEditor } from "@/components/admin/crm-cms-editors";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export default async function AdminLeadDashboardCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Broker Lead CRM CMS" />;
    }
    throw error;
  }

  if (!(await isFeatureEnabledServer("advanced_crm_modules"))) {
    return (
      <AdminShell
        title="Broker Lead Dashboard & Pipeline CMS"
        eyebrow="Website & Merchandising"
        description="Manage Broker CRM workspace copy, follow-up timezone notices, and lead lifecycle stage guidance."
      >
        <FeatureLockedScreen featureKey="advanced_crm_modules" />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Broker Lead Dashboard & Pipeline CMS"
      eyebrow="Website & Merchandising"
      description="Manage Broker CRM workspace copy, follow-up timezone notices, and lead lifecycle stage guidance."
    >
      <CrmCmsEditor focus="lead-dashboard" />
    </AdminShell>
  );
}

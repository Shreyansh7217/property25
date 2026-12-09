import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminSeoWorkspace } from "@/components/admin/admin-seo-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminSeoOverviewPage() {
  const actor = await getCachedCurrentActor();
  if (
    !actor.isAuthenticated ||
    (!hasPermission(actor, "admin:access_dashboard") &&
      !hasPermission(actor, "admin:manage_cms_content"))
  ) {
    return <AdminAccessNotice area="Technical SEO & Discovery Governance" />;
  }

  return <AdminSeoWorkspace initialTab="OVERVIEW" />;
}

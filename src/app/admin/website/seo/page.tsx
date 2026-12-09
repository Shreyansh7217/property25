import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminSeoWorkspace } from "@/components/admin/admin-seo-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminWebsiteSeoCmsPage() {
  const actor = await getCachedCurrentActor();
  if (
    !actor.isAuthenticated ||
    (!hasPermission(actor, "admin:manage_cms_content") &&
      !hasPermission(actor, "admin:manage_cms_settings"))
  ) {
    return <AdminAccessNotice area="Website SEO CMS & Templates" />;
  }

  return <AdminSeoWorkspace initialTab="GLOBAL_CMS" />;
}

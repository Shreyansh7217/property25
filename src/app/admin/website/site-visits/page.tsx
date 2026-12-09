import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { CrmCmsEditor } from "@/components/admin/crm-cms-editors";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminSiteVisitsCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Site Visits CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Site Visits Messaging & Policy CMS"
      eyebrow="Website & Merchandising"
      description="Manage site visit instructions, confirmation notices, and cancellation guidance copy."
    >
      <CrmCmsEditor focus="site-visits" />
    </AdminShell>
  );
}

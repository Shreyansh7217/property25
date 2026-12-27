import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageBuilderStudio } from "@/components/admin/page-builder-studio";
import { AdminCmsSubnav } from "@/components/admin/platform-ops-primitives";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminWebsitePagesIndexPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Website Page Builder" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Website Page Builder"
      eyebrow="Content Management"
      description="Company, marketing and legal pages. Edit, preview and publish them."
    >
      <div className="space-y-5">
        <AdminCmsSubnav active="pages" />
        <PageBuilderStudio />
      </div>
    </AdminShell>
  );
}

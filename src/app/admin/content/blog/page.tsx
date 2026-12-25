import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { AdminCmsSubnav } from "@/components/admin/platform-ops-primitives";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminBlogIndexPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Editorial Content Management" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Editorial Content Studio"
      eyebrow="Knowledge & Blog CMS"
      description="Manage blog articles, property guides, help center articles, and shared FAQs."
    >
      <div className="space-y-5">
        <AdminCmsSubnav active="blog" />
        <EditorialContentStudio initialMode="ARTICLES" />
      </div>
    </AdminShell>
  );
}

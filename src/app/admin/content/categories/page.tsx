import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminContentCategoriesPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Editorial Content Categories" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Editorial Categories"
      eyebrow="Knowledge & Blog CMS"
      description="Organize blog posts, guides, and knowledge center topics across real estate themes."
    >
      <EditorialContentStudio initialMode="CATEGORIES" />
    </AdminShell>
  );
}

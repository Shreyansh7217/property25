import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageBuilderStudio } from "@/components/admin/page-builder-studio";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminWebsitePagesNewPage() {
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
      title="New Website Page"
      eyebrow="Enterprise CMS"
      description="Draft a new structured website page with dynamic sections and SEO metadata."
    >
      <PageBuilderStudio startInCreateMode={true} />
    </AdminShell>
  );
}

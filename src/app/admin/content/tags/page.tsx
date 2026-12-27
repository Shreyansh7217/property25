import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminContentTagsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Editorial Content Tags" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Editorial Tags"
      eyebrow="Blog & Guides"
      description="Tags that help readers find articles, guides and FAQs."
    >
      <EditorialContentStudio initialMode="TAGS" />
    </AdminShell>
  );
}

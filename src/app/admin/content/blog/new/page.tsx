import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminBlogNewPage() {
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
      title="New Editorial Article"
      eyebrow="Blog & Guides"
      description="Write a new article, buyer guide or help page."
    >
      <EditorialContentStudio initialMode="ARTICLES" startInCreateMode={true} />
    </AdminShell>
  );
}

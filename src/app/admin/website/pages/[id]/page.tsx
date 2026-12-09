import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageBuilderStudio } from "@/components/admin/page-builder-studio";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminWebsitePageEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Website Page Builder" />;
    }
    throw error;
  }

  const { id } = await params;
  return (
    <AdminShell
      title="Edit Website Page"
      eyebrow="Enterprise CMS"
      description="Modify dynamic page sections, preview draft revisions, and publish updates."
    >
      <PageBuilderStudio initialPageId={id} />
    </AdminShell>
  );
}

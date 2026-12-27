import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminBlogEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Editorial Content Management" />;
    }
    throw error;
  }

  const { id } = await params;
  return (
    <AdminShell
      title="Edit Editorial Article"
      eyebrow="Blog & Guides"
      description="Edit the text, cover image, categories, tags and search details."
    >
      <EditorialContentStudio initialMode="ARTICLES" initialArticleId={id} />
    </AdminShell>
  );
}

import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { SearchPageCmsEditor } from "@/components/admin/cms-showcase-editors";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminSearchPageCmsRoute() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Search page CMS management" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Search Page CMS"
      eyebrow="Content Management"
      description="Headings, intro text, banner, messages, FAQs and search details for the search page."
    >
      <SearchPageCmsEditor />
    </AdminShell>
  );
}

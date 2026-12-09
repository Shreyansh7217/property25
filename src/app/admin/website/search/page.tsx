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
      eyebrow="Website & Merchandising"
      description="Control public search headings, introductory text, curated architectural hero banner photography, empty-state messaging, CTAs, FAQs, and SEO templates for /properties."
    >
      <SearchPageCmsEditor />
    </AdminShell>
  );
}

import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { SearchPageCmsEditor } from "@/components/admin/cms-showcase-editors";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminPropertyResultsCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property results page CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Property Results Page CMS"
      eyebrow="Content Management"
      description="Headings, category text, banner, messages, FAQs and search details for the results page."
    >
      <SearchPageCmsEditor />
    </AdminShell>
  );
}

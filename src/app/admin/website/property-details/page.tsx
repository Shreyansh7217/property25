import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { PropertyDetailCmsEditor } from "@/components/admin/property-detail-cms-editor";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminPropertyDetailsCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property Details CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Property Details Page CMS"
      eyebrow="Content Management"
      description="Layout, sections, headings, buttons, notices, FAQs and search details for the property page."
    >
      <PropertyDetailCmsEditor />
    </AdminShell>
  );
}

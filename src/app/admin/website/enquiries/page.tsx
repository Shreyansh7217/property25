import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { CrmCmsEditor } from "@/components/admin/crm-cms-editors";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Enquiries Portal CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Buyer & Owner Enquiries CMS"
      eyebrow="Content Management"
      description="Headings, status text and empty messages on the enquiry pages."
    >
      <CrmCmsEditor focus="enquiries" />
    </AdminShell>
  );
}

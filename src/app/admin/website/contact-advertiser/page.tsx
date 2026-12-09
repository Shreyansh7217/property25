import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { CrmCmsEditor } from "@/components/admin/crm-cms-editors";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminContactAdvertiserCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Contact Advertiser CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Contact Advertiser & Callback Form CMS"
      eyebrow="Website & Merchandising"
      description="Configure headings, CTA buttons, privacy & WhatsApp consent text, and success confirmations for the public Contact Advertiser drawer."
    >
      <CrmCmsEditor focus="contact-advertiser" />
    </AdminShell>
  );
}

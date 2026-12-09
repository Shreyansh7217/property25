import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { OwnerDashboardCmsEditor } from "@/components/admin/owner-dashboard-cms-editor";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminOwnerDashboardCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Owner Dashboard CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Owner Dashboard CMS"
      eyebrow="Website & Merchandising"
      description="Configure Owner Dashboard welcome banners, onboarding messaging, module visibility flags, owner guidance tips, FAQs, and draft/publish revisions."
    >
      <OwnerDashboardCmsEditor />
    </AdminShell>
  );
}

import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { BrokerDashboardCmsEditor } from "@/components/admin/broker-dashboard-cms-editor";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminBrokerDashboardCmsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Broker Dashboard CMS" />;
    }
    throw error;
  }

  return (
    <AdminShell
      title="Broker & Agency Dashboard CMS"
      eyebrow="Content Management"
      description="Text, visible sections and FAQs on the broker dashboard."
    >
      <BrokerDashboardCmsEditor />
    </AdminShell>
  );
}

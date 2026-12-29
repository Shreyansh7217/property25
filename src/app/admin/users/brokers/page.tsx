import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminBrokersConsole } from "@/components/admin/admin-brokers-console";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { listAdminBrokers } from "@/modules/broker/admin-service";

export const dynamic = "force-dynamic";

export default async function AdminBrokersPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:view_users");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Broker Directory" />;
    }
    throw error;
  }

  const initialData = await listAdminBrokers(actor, { page: 1, pageSize: 25 });

  return (
    <AdminShell
      title="Brokers"
      eyebrow="User Management"
      description="Broker accounts with their agency, RERA, verification and listings."
    >
      <AdminBrokersConsole initialData={initialData} />
    </AdminShell>
  );
}

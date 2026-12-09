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
      title="Real Estate Brokers & Channel Partners"
      eyebrow="Partner Governance"
      description="Inspect registered brokers, review RERA and business verification submissions, check agency affiliations, and audit property inventory metrics."
    >
      <AdminBrokersConsole initialData={initialData} />
    </AdminShell>
  );
}

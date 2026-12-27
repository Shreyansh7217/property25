import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminAgenciesConsole } from "@/components/admin/admin-agencies-console";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { listAdminAgencies } from "@/modules/broker/admin-service";

export const dynamic = "force-dynamic";

export default async function AdminAgenciesPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:view_users");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Agencies" />;
    }
    throw error;
  }

  const initialData = await listAdminAgencies(actor, { page: 1, pageSize: 25 });

  return (
    <AdminShell
      title="Agencies"
      eyebrow="User Management"
      description="Agency accounts with their RERA details, team and listings."
    >
      <AdminAgenciesConsole initialData={initialData} />
    </AdminShell>
  );
}

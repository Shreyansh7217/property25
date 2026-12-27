import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";
import { AuditLogConsole } from "@/components/admin/audit-log-console";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  try { assertPermission(await getCurrentActor(), "admin:view_audit_logs"); }
  catch (error) {
    if (error instanceof AuthorizationError) return <AdminAccessNotice area="Audit logs" />;
    throw error;
  }
  return (
    <AdminShell
      title="Audit Logs"
      eyebrow="Administration"
      description="Who changed what, and when. These records cannot be edited."
    >
      <AuditLogConsole />
    </AdminShell>
  );
}

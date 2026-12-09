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
      eyebrow="Platform Compliance"
      description="Immutable change history across CMS publications, taxonomy definitions, field configurations, and India location updates."
    >
      <AuditLogConsole />
    </AdminShell>
  );
}

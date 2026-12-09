import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminAuditLogsLoading() {
  return (
    <AdminShell
      title="Audit Logs"
      eyebrow="System Governance"
      description="Loading immutable audit history..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

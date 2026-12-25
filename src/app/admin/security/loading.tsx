import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSecurityCenterLoading() {
  return (
    <AdminShell
      title="Security Center & Access Governance"
      eyebrow="Platform Security & RBAC"
      description="Loading administrative staff accounts, RBAC matrix, active sessions, and authentication posture..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

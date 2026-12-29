import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminLeadsLoading() {
  return (
    <AdminShell
      title="Central CRM & Lead Management"
      eyebrow="Operations"
      description="Loading leads..."
    >
      <AdminTableSkeleton rows={8} columns={6} />
    </AdminShell>
  );
}

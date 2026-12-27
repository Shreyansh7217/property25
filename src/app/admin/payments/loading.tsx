import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminPaymentsLoading() {
  return (
    <AdminShell
      title="Payments"
      eyebrow="Finance"
      description="Loading payments..."
    >
      <AdminTableSkeleton rows={8} columns={6} />
    </AdminShell>
  );
}

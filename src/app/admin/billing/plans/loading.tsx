import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminBillingPlansLoading() {
  return (
    <AdminShell
      title="Membership Plans & Versioning"
      eyebrow="Finance"
      description="Loading plans..."
    >
      <AdminTableSkeleton rows={6} columns={4} />
    </AdminShell>
  );
}

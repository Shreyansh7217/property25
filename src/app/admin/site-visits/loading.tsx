import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSiteVisitsLoading() {
  return (
    <AdminShell
      title="Site Visits"
      eyebrow="Operations"
      description="Loading site visits..."
    >
      <AdminTableSkeleton rows={6} columns={4} />
    </AdminShell>
  );
}

import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSiteVisitsLoading() {
  return (
    <AdminShell
      title="Site Visit Operations & Verification"
      eyebrow="Central CRM · Site Visits"
      description="Loading scheduled site visits across active listings..."
    >
      <AdminTableSkeleton rows={6} columns={4} />
    </AdminShell>
  );
}

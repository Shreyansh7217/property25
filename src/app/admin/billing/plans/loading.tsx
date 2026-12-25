import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminBillingPlansLoading() {
  return (
    <AdminShell
      title="Membership Plans & Versioning"
      eyebrow="Monetization Control Center · Catalog"
      description="Loading versioned commercial plans and account eligibility rules..."
    >
      <AdminTableSkeleton rows={6} columns={4} />
    </AdminShell>
  );
}

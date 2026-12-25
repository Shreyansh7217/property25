import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminLeadsLoading() {
  return (
    <AdminShell
      title="Central CRM & Lead Management"
      eyebrow="Central CRM · Leads & Enquiries"
      description="Loading platform leads, broker assignment queues, and CRM analytics..."
    >
      <AdminTableSkeleton rows={8} columns={6} />
    </AdminShell>
  );
}

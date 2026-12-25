import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminPaymentsLoading() {
  return (
    <AdminShell
      title="Revenue, Payments & Financial Operations"
      eyebrow="Monetization Control Center"
      description="Loading server-verified transactions, revenue aggregates, invoices, and reconciliation checks..."
    >
      <AdminTableSkeleton rows={8} columns={6} />
    </AdminShell>
  );
}

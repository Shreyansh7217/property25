import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSupportTicketsLoading() {
  return (
    <AdminShell
      title="Support Tickets"
      eyebrow="Operations"
      description="Loading support tickets..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

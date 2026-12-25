import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSupportTicketsLoading() {
  return (
    <AdminShell
      title="Support Tickets"
      eyebrow="Support & Trust Operations"
      description="Loading customer support queue and conversation threads..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

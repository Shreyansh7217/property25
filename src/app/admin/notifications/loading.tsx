import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminNotificationsLoading() {
  return (
    <AdminShell
      title="Notification & Communication Engine"
      eyebrow="CRM & Communications"
      description="Loading provider health, templates, outbox queue, and delivery audit logs..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

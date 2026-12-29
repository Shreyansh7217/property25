import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminGlobalSettingsLoading() {
  return (
    <AdminShell
      title="Settings"
      eyebrow="Platform Governance"
      description="Loading settings..."
    >
      <AdminTableSkeleton rows={6} columns={4} showThumbnail={false} />
    </AdminShell>
  );
}

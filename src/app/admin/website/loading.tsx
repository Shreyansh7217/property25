import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function WebsiteControlCenterLoading() {
  return (
    <AdminShell
      title="Website Management"
      eyebrow="Website Control Center"
      description="Loading website management studios..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

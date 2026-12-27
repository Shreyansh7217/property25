import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSecurityCenterLoading() {
  return (
    <AdminShell
      title="Security & Access"
      eyebrow="Administration"
      description="Loading security details..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

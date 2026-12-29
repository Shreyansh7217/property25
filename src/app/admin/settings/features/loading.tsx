import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function FeatureManagementLoading() {
  return (
    <AdminShell
      title="Feature Management"
      eyebrow="Administration"
      description="Loading features..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

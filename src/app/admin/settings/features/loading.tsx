import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function FeatureManagementLoading() {
  return (
    <AdminShell
      title="Feature Management"
      eyebrow="Module Governance"
      description="Loading feature lock registry..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

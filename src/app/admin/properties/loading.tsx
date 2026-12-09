import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminPropertiesLoading() {
  return (
    <AdminShell
      title="Properties"
      eyebrow="Property Operations"
      description="Loading property inventory..."
    >
      <AdminTableSkeleton rows={8} columns={6} showThumbnail={true} />
    </AdminShell>
  );
}

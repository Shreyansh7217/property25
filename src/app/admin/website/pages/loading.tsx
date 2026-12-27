import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function PageBuilderLoading() {
  return (
    <AdminShell
      title="Website Page Builder"
      eyebrow="Content Management"
      description="Loading pages..."
    >
      <AdminTableSkeleton rows={6} columns={4} showThumbnail={false} />
    </AdminShell>
  );
}

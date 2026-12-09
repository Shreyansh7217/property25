import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminLocationsLoading() {
  return (
    <AdminShell
      title="India Locations"
      eyebrow="Geographic Hierarchy"
      description="Loading location records..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

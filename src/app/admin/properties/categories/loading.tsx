import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminCategoriesLoading() {
  return (
    <AdminShell
      title="Property Categories"
      eyebrow="Taxonomy Management"
      description="Loading property categories and subtypes..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

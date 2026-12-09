import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function SeoLoading() {
  return (
    <AdminShell
      title="SEO Control Center"
      eyebrow="Technical SEO"
      description="Loading SEO audit and templates..."
    >
      <AdminTableSkeleton rows={6} columns={4} showThumbnail={false} />
    </AdminShell>
  );
}

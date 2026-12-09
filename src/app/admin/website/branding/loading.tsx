import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function BrandingLoading() {
  return (
    <AdminShell
      title="Logo & Branding"
      eyebrow="Brand Identity"
      description="Loading branding assets..."
    >
      <AdminTableSkeleton rows={5} columns={4} showThumbnail={true} />
    </AdminShell>
  );
}

import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function BlogStudioLoading() {
  return (
    <AdminShell
      title="Editorial Content Studio"
      eyebrow="Blog, Guides & FAQs"
      description="Loading articles and guides..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={true} />
    </AdminShell>
  );
}

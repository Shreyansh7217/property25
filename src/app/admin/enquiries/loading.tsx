import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminEnquiriesLoading() {
  return (
    <AdminShell
      title="Enquiries & Requests"
      eyebrow="Operations"
      description="Loading enquiries..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

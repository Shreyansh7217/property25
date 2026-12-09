import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminEnquiriesLoading() {
  return (
    <AdminShell
      title="Enquiries & Requests"
      eyebrow="Enquiries, Callbacks & Listing Requests"
      description="Loading inbound enquiries..."
    >
      <AdminTableSkeleton rows={8} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

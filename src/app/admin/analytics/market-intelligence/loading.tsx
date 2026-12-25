import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminMarketIntelligenceLoading() {
  return (
    <AdminShell
      title="Business Intelligence & Market Analytics"
      eyebrow="Platform Analytics & Reporting"
      description="Loading factual marketplace inventory metrics and data quality diagnostics..."
    >
      <AdminTableSkeleton rows={6} columns={5} showThumbnail={false} />
    </AdminShell>
  );
}

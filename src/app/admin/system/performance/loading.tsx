import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSystemPerformanceLoading() {
  return (
    <AdminShell
      title="System Performance, Core Web Vitals & Observability"
      eyebrow="System Health"
      description="Collecting live PostgreSQL latency, Core Web Vitals, and background queue diagnostics..."
    >
      <AdminTableSkeleton rows={6} columns={4} showThumbnail={false} />
    </AdminShell>
  );
}

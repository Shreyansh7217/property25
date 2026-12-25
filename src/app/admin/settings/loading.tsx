import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminGlobalSettingsLoading() {
  return (
    <AdminShell
      title="Global Platform Settings & Integrations"
      eyebrow="Platform Governance"
      description="Loading platform configuration and third-party integration readiness..."
    >
      <AdminTableSkeleton rows={6} columns={4} showThumbnail={false} />
    </AdminShell>
  );
}

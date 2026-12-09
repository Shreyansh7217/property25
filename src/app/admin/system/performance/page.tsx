import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminPerformanceWorkspace } from "@/components/admin/admin-performance-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminSystemPerformancePage() {
  const actor = await getCachedCurrentActor();
  if (
    !actor.isAuthenticated ||
    (!hasPermission(actor, "admin:access_dashboard") &&
      !hasPermission(actor, "admin:manage_system_settings"))
  ) {
    return <AdminAccessNotice area="System Performance & Observability" />;
  }

  return <AdminPerformanceWorkspace />;
}

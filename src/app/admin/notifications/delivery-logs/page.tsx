import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import { AdminShell } from "@/components/admin/admin-shell";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminNotificationDeliveryLogsPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !hasPermission(actor, "admin:access_dashboard")) {
    return <AdminAccessNotice area="Notification Delivery Logs" />;
  }

  return (
    <AdminShell
      title="Notification Delivery Logs"
      eyebrow="CRM & Communications"
      description="Inspect privacy-masked external delivery outcomes, attempt counts, provider message references, and failure codes."
    >
      <AdminNotificationsWorkspace initialTab="DELIVERY_LOGS" />
    </AdminShell>
  );
}

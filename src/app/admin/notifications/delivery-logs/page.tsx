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
      eyebrow="Notifications"
      description="What happened to each email, SMS and WhatsApp message. Contact details are partly hidden."
    >
      <AdminNotificationsWorkspace initialTab="DELIVERY_LOGS" />
    </AdminShell>
  );
}

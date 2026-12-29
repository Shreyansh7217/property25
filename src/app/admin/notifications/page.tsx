import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import { AdminShell } from "@/components/admin/admin-shell";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !hasPermission(actor, "admin:access_dashboard")) {
    return <AdminAccessNotice area="Notification & Communication Engine" />;
  }

  return (
    <AdminShell
      title="Notification & Communication Engine"
      eyebrow="Notifications"
      description="In-app alerts, email, SMS and WhatsApp delivery, reminders and templates."
    >
      <AdminNotificationsWorkspace initialTab="OVERVIEW" />
    </AdminShell>
  );
}

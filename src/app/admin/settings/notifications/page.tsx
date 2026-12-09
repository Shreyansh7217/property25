import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import { AdminShell } from "@/components/admin/admin-shell";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminNotificationSettingsPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !hasPermission(actor, "admin:access_dashboard")) {
    return <AdminAccessNotice area="Notification Provider & Worker Settings" />;
  }

  return (
    <AdminShell
      title="Notification Provider & Worker Settings"
      eyebrow="System Settings"
      description="Configure active communication providers, reminder intervals, outbox retry policies, and demo outbound safeguards."
    >
      <AdminNotificationsWorkspace initialTab="SETTINGS" />
    </AdminShell>
  );
}

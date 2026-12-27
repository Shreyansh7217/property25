import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import { AdminShell } from "@/components/admin/admin-shell";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminNotificationQueuePage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !hasPermission(actor, "admin:access_dashboard")) {
    return <AdminAccessNotice area="Outbox Queue & Scheduled Reminders" />;
  }

  return (
    <AdminShell
      title="Outbox Queue & Scheduled Reminders"
      eyebrow="Notifications"
      description="Messages waiting to go out, failed ones you can retry, and scheduled reminders."
    >
      <AdminNotificationsWorkspace initialTab="QUEUE" />
    </AdminShell>
  );
}

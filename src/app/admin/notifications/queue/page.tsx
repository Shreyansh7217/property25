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
      eyebrow="Background Processing"
      description="Inspect pending outbox jobs, retry eligible failed deliveries, and review or cancel scheduled site visit and follow-up reminders."
    >
      <AdminNotificationsWorkspace initialTab="QUEUE" />
    </AdminShell>
  );
}

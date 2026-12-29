import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import { AdminShell } from "@/components/admin/admin-shell";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminNotificationTemplatesPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !hasPermission(actor, "admin:manage_cms_content")) {
    return <AdminAccessNotice area="Notification & Email Template Studio" />;
  }

  return (
    <AdminShell
      title="Notification & Email Template Studio"
      eyebrow="Notifications"
      description="Email, SMS (DLT) and WhatsApp templates with preview and version history."
    >
      <AdminNotificationsWorkspace initialTab="TEMPLATES" />
    </AdminShell>
  );
}

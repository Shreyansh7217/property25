import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import { AdminShell } from "@/components/admin/admin-shell";
import { hasPermission } from "@/lib/auth/rbac";
import { getCachedCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminWebsiteNotificationsCmsPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !hasPermission(actor, "admin:manage_cms_content")) {
    return <AdminAccessNotice area="Notification Center & Email Branding CMS" />;
  }

  return (
    <AdminShell
      title="Notification Center & Email Branding CMS"
      eyebrow="Website CMS"
      description="Manage Notification Center headings, empty states, preferences guidance, and email branding presentation with draft/publish versioning."
    >
      <AdminNotificationsWorkspace initialTab="CMS" />
    </AdminShell>
  );
}

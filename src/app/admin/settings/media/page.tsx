import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { MediaSettingsConsole } from "@/components/admin/media-settings-console";
import { AdminGovernanceSubnav } from "@/components/admin/security-governance-primitives";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";
import { getUnifiedMediaStorageStatus } from "@/modules/media/providers";
import { getMediaPlatformSettings } from "@/modules/media/service";

export const dynamic = "force-dynamic";

export default async function AdminMediaSettingsPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:manage_cms_media");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Media Storage Settings" />;
    }
    throw error;
  }

  const [settings, storage] = await Promise.all([
    getMediaPlatformSettings(),
    Promise.resolve(getUnifiedMediaStorageStatus()),
  ]);

  const canEditSettings = actor.roles.includes("SUPER_ADMIN");
  return (
    <AdminShell
      title="Media Storage & Quotas"
      eyebrow="Settings"
      description="Upload limits, image sizes, allowed file types and how long unused files are kept."
    >
      <div className="space-y-5">
        <AdminGovernanceSubnav active="media-settings" />
        <MediaSettingsConsole
          initialSettings={settings}
          storageStatus={storage}
          canEditSettings={canEditSettings}
        />
      </div>
    </AdminShell>
  );
}

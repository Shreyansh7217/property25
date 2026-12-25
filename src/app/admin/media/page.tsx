import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { MediaLibraryWorkspace } from "@/components/admin/media-library-workspace";
import { AdminCmsSubnav } from "@/components/admin/platform-ops-primitives";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminMediaLibraryPage() {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:manage_cms_media");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Centralized Media Library" />;
    }
    throw error;
  }

  const canPermanentDelete = actor.roles.includes("SUPER_ADMIN");
  return (
    <AdminShell
      title="Images & Videos"
      eyebrow="Simple Media Manager"
      description="Upload photos, walkthrough videos, or PDFs with 1 click, copy links, edit names, or delete unused files."
    >
      <div className="space-y-5">
        <AdminCmsSubnav active="media" />
        <MediaLibraryWorkspace canPermanentDelete={canPermanentDelete} />
      </div>
    </AdminShell>
  );
}

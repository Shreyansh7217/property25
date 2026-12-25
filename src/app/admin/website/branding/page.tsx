import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminShell } from "@/components/admin/admin-shell";
import { BrandingStudio } from "@/components/admin/branding-studio";
import { AdminCmsSubnav } from "@/components/admin/platform-ops-primitives";
import { AuthorizationError, assertPermission, getCurrentActor } from "@/lib/auth/session";
import { getCmsSettingsDraft } from "@/modules/cms/service";
import { getBrandingConfiguration } from "@/modules/media/service";

export const dynamic = "force-dynamic";

export default async function AdminWebsiteBrandingPage() {
  let actor;
  try {
    actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_cms_settings");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Website Branding & Icon Management" />;
    }
    throw error;
  }

  const [config, cmsSettings] = await Promise.all([
    getBrandingConfiguration(),
    getCmsSettingsDraft(actor).catch(() => null),
  ]);

  return (
    <AdminShell
      title="Brand Assets & Favicon"
      eyebrow="Website Identity"
      description="Manage property25 display name, logos, favicons, Open Graph images, and fallback property imagery with draft/publish workflow."
    >
      <div className="space-y-5">
        <AdminCmsSubnav active="branding" />
        <BrandingStudio
          initialPublished={config.published}
          initialDraft={config.draft}
          initialVersion={config.version}
          initialPublishedVersion={config.publishedVersion}
          initialSiteSettings={cmsSettings?.draftPayload ?? null}
          initialSiteSettingsVersion={cmsSettings?.version ?? 1}
        />
      </div>
    </AdminShell>
  );
}

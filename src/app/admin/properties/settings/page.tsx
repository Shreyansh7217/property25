import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminPostingSettingsConsole } from "@/components/admin/admin-posting-settings-console";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  assertPermission,
  AuthorizationError,
  getCurrentActor,
} from "@/lib/auth/session";
import { getPropertyPostingSettings } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export default async function AdminPostingSettingsPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_system_settings");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Property Posting Settings" />;
    }
    throw error;
  }

  const settings = await getPropertyPostingSettings();

  return (
    <AdminShell
      title="Property Posting Policies & Limits"
      eyebrow="Property Taxonomy & Inventory"
      description="Configure upload limits, moderation enforcement, re-review rules on published edits, permitted purposes, and eligible posting roles."
    >
      <AdminPostingSettingsConsole initialSettings={settings} />
    </AdminShell>
  );
}

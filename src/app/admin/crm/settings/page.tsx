import { redirect } from "next/navigation";
import { AdminCrmSettingsConsole } from "@/components/admin/admin-crm-settings-console";
import { assertPermission, AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { getWhatsappConfigStatus } from "@/modules/crm/whatsapp";

export const dynamic = "force-dynamic";

export default async function AdminCrmSettingsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/admin/sign-in?redirectTo=%2Fadmin%2Fcrm%2Fsettings");
  }

  try {
    assertPermission(actor, "admin:view_users");
    const settings = await getCrmPlatformSettings();
    const whatsappStatus = getWhatsappConfigStatus();
    return (
      <AdminCrmSettingsConsole
        initialSettings={settings}
        whatsappStatus={whatsappStatus}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}

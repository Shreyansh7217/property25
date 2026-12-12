import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { EarlyAccessCampaignSettings } from "@/components/admin/early-access-campaign-settings";
import { EarlyAccessLeadsWorkspace } from "@/components/admin/early-access-leads-workspace";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { listEarlyAccessLeads } from "@/modules/accounts/early-access";

export const dynamic = "force-dynamic";

export default async function EarlyAccessLeadsPage() {
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/admin/sign-in?redirectTo=%2Fadmin%2Fleads%2Fearly-access");
  }
  try {
    const [initialData, campaignSettings] = await Promise.all([
      listEarlyAccessLeads(actor, new URLSearchParams()),
      getEarlyAccessCampaignConfig(),
    ]);
    return (
      <AdminShell
        title="₹25 Early Access Leads"
        eyebrow="CRM · Campaign Leads"
        description="Review consented Property25 campaign registrations, assign follow-up status, record notes and export lead data."
      >
        <div className="space-y-6">
          <EarlyAccessCampaignSettings
            initial={campaignSettings}
            canManage={hasPermission(actor, "admin:manage_cms_settings")}
          />
          <EarlyAccessLeadsWorkspace
            initialData={JSON.parse(JSON.stringify(initialData))}
            canManage={hasPermission(actor, "admin:manage_users")}
          />
        </div>
      </AdminShell>
    );
  } catch (error) {
    if (error instanceof AuthorizationError) redirect("/dashboard");
    throw error;
  }
}

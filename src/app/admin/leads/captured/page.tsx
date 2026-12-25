import { getCurrentActor } from "@/lib/auth/session";
import { adminProspects } from "@/modules/accounts/leads";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProspectWorkspace } from "@/components/admin/prospect-workspace";
import { hasPermission } from "@/lib/auth/rbac";

export const dynamic = "force-dynamic";

export default async function Page() {
  const actor = await getCurrentActor();
  const data = await adminProspects(actor, new URLSearchParams());
  return (
    <AdminShell
      title="Potential User Leads"
      eyebrow="Central CRM · Captured Prospects"
      description="Inspect registered users, launch waitlist consent records, property browsing interest, and explicit staff lead qualification."
    >
      <ProspectWorkspace
        canManage={hasPermission(actor, "admin:manage_users")}
        initial={JSON.parse(JSON.stringify(data))}
      />
    </AdminShell>
  );
}

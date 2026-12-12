import { redirect } from "next/navigation";
import { AdminCrmWorkspace } from "@/components/admin/admin-crm-workspace";
import { AuthorizationError, getCachedCurrentActor } from "@/lib/auth/session";
import { listAdminCrmOverview } from "@/modules/crm/admin-service";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  const actor = await getCachedCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/admin/sign-in?redirectTo=%2Fadmin%2Fleads");
  }

  try {
    const overview = await listAdminCrmOverview(actor, { page: 1, pageSize: 25 });
    return (
      <AdminCrmWorkspace
        initialData={overview}
        initialTab="outbox"
        title="Admin Lead Oversight & CRM Outbox"
        description="Oversee agency lead routing, lifecycle status distribution, and outbox delivery health across property25."
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
